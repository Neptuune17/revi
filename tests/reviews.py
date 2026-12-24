"""Rappels espacés et « Quoi de neuf », y compris la mise à jour depuis une version sans rappels avec une progression existante.
Lancement : python3 tests/reviews.py (le script sert lui-même une copie de l'appli)."""
import os, re, sys, shutil, tempfile
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _site import make_site, CONFIG_LOCAL, ROOT
SHOTS = os.environ.get("REVI_SHOTS", os.path.join(tempfile.gettempdir(), "revi-shots")); os.makedirs(SHOTS, exist_ok=True)
problems = []

def check(cond, msg):
    print(("ok: " if cond else "ÉCHEC: ") + msg)
    if not cond: problems.append(msg)

def open_page(b, url, **kw):
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="fr-FR", **kw)
    page = ctx.new_page()
    page.errors = []
    page.on("pageerror", lambda e: page.errors.append(str(e)))
    page.on("console", lambda m: page.errors.append(m.text) if m.type == "error" else None)
    page.goto(url); page.wait_for_function("window.revi && revi.store.state.ready")
    return page

# Données d'avant 1.5.0 : 25 cartes maîtrisées dans deux séries, 1 en cours, 1 pas vue. Aucune date de rappel.
LEGACY = """() => {
  const mk = (p, n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [p + i, { term: p + ' terme ' + i, definition: p + ' réponse ' + i, order: i, starred: false }]));
  const done = (p, n, t) => Object.fromEntries(Array.from({ length: n }, (_, i) => [p + i, { lvl: 2, ok: 3, ko: 1, last: t + i }]));
  localStorage.setItem('revi.theme', '"light"');
  localStorage.setItem('revi.data.v1', JSON.stringify({ folders: {},
    sets: { sA: { title: 'Allemand', folder: '', cards: mk('a', 17), createdAt: 1, updatedAt: 1 }, sB: { title: 'Anglais', folder: '', cards: mk('b', 10), createdAt: 1, updatedAt: 1 } },
    progress: { sA: { cards: { ...done('a', 15, 1000), a15: { lvl: 1, ok: 1, last: 5 } }, best: { match: 21400 } }, sB: { cards: done('b', 10, 9000) } } }));
}"""
CARDS = "() => { const p = revi.store.state.progress; return { ...p.sA.cards, ...p.sB.cards }; }"
DAY = "async (n) => { const u = await import('./js/util.js'); return u.addDays(u.dayKey(), n); }"
IN_DAYS = lambda page, n: page.evaluate(DAY, n)

def answer(page, wrong=False, skip=False):
    prompt = page.locator(".prompt").inner_text()
    if skip: page.get_by_role("button", name="Je ne sais pas").click()
    else:
        page.get_by_label("Votre réponse").fill("n'importe quoi" if wrong else prompt.replace("terme", "réponse"))
        page.get_by_role("button", name="Valider").click()
    letter, i = prompt.split()[0], prompt.split()[-1]
    return letter + i

def update_checks(b):
    """Vraie mise à jour : l'ancienne version est en cache, la nouvelle arrive, l'utilisateur touche « Mettre à jour »."""
    url, stop = make_site(CONFIG_LOCAL)
    edits = {"js/version.js": r"'[\d.]+'", "sw.js": r"(?<=CACHE_VERSION = )'[\d.]+'"}
    versions = []
    for f, pattern in edits.items():
        text = open(os.path.join(ROOT, f), encoding="utf8").read()
        versions.append(re.search(pattern, text).group())
        open(os.path.join(stop.site, f), "w", encoding="utf8").write(re.sub(pattern, "'0.0.1'", text))
    check(versions[0] == versions[1], f"même version dans js/version.js et sw.js ({versions})")
    page = open_page(b, url)
    check(page.locator("dialog").count() == 0, "premier lancement : pas de « Quoi de neuf » pour un nouvel utilisateur")
    page.wait_for_timeout(1500)  # l'appli se recharge seule quand le service worker prend la main
    page.wait_for_function("navigator.serviceWorker.controller && window.revi && revi.store.state.ready")
    page.evaluate(LEGACY); page.evaluate("localStorage.removeItem('revi.seenVersion')")  # les versions d'avant 1.5.0 ne la notaient pas
    for f in edits: shutil.copy(os.path.join(ROOT, f), os.path.join(stop.site, f))
    page.evaluate("navigator.serviceWorker.getRegistration().then(r => r.update()).then(() => 1)")
    page.get_by_role("button", name="Mettre à jour").click()
    page.locator("dialog").wait_for()
    text = page.locator("dialog").inner_text()
    check("Quoi de neuf" in text and page.evaluate("import('./js/news.js').then(m => m.NEWS[0].items[0].title)") in text, "après « Mettre à jour », « Quoi de neuf » présente la dernière nouveauté")
    page.wait_for_timeout(300); page.screenshot(path=f"{SHOTS}/r1-quoi-de-neuf.png")
    page.get_by_role("button", name="Compris").click()
    page.screenshot(path=f"{SHOTS}/r2-accueil.png")
    page.reload(); page.wait_for_function("window.revi && revi.store.state.ready"); page.wait_for_timeout(200)
    check(page.locator("dialog").count() == 0, "« Quoi de neuf » ne s'affiche qu'une fois")
    page.goto(url + "#/settings"); page.get_by_role("button", name="Voir les nouveautés").click()
    check("Quoi de neuf" in page.locator("dialog").inner_text(), "« Quoi de neuf » reste accessible depuis les Réglages")
    page.get_by_role("button", name="Compris").click()
    check(not page.errors, f"mise à jour sans erreur JavaScript {page.errors[:3]}")
    page.context.close(); stop()

def review_checks(b):
    url, stop = make_site(CONFIG_LOCAL)
    page = open_page(b, url, service_workers="block")
    page.evaluate(LEGACY); page.reload(); page.wait_for_function("window.revi && revi.store.state.ready")
    if page.locator("dialog").count(): page.get_by_role("button", name="Compris").click()

    # ---------- Progression d'avant la mise à jour ----------
    cards = page.evaluate(CARDS)
    days = [IN_DAYS(page, i) for i in range(4)]
    spread = [sum(1 for c in cards.values() if c.get("due") == d) for d in days]
    check(spread == [10, 10, 5, 0], f"25 cartes déjà maîtrisées étalées sur 3 jours ({spread})")
    check(all(cards[f"a{i}"]["due"] == days[0] for i in range(10)), "les plus anciennement révisées d'abord")
    check(cards["a0"]["lvl"] == 2 and cards["a0"]["ok"] == 3 and cards["a0"]["ko"] == 1 and "due" not in cards["a15"]
          and page.evaluate("revi.store.progressOf('sA').best.match") == 21400, "niveaux, compteurs et records conservés")
    before = page.evaluate("JSON.stringify(revi.store.state.progress)")
    page.reload(); page.wait_for_function("window.revi && revi.store.state.ready")
    check(page.evaluate("JSON.stringify(revi.store.state.progress)") == before, "l'étalement n'est pas refait au lancement suivant")

    # ---------- Accueil et maximum par jour ----------
    # 5 cartes de la série B sont en retard d'un jour, à la dernière étape : elles passent en premier, mélangées à la série A
    page.evaluate("(d) => revi.store.backend.apply('progress', 'sB', { cards: Object.fromEntries([0, 1, 2, 3, 4].map(i => ['b' + i, { due: d, box: 5 }])) })", IN_DAYS(page, -1))
    banner = page.locator(".review-banner")
    check("15 cartes de 2 séries" in banner.inner_text(), f"accueil : {banner.inner_text()!r}")
    banner.click(); page.locator(".prompt").wait_for()
    page.locator("summary").click(); page.get_by_role("button", name="10", exact=True).click(); page.locator("summary").click()
    check(page.locator(".count").inner_text() == "0 / 10", "maximum de 10 par jour respecté")
    check(page.locator(".choice").count() == 0, "réponse écrite, pas de QCM")
    page.screenshot(path=f"{SHOTS}/r3-rappel.png")

    # ---------- Séance ----------
    wrong = answer(page, wrong=True)
    page.screenshot(path=f"{SHOTS}/r4-erreur.png")
    c = page.evaluate(CARDS)[wrong]
    check(c["box"] == 0 and c["due"] == days[1] and c["lvl"] == 2, f"erreur : la carte revient demain et reste maîtrisée ({c})")
    page.get_by_role("button", name="Continuer").click()
    over = answer(page, wrong=True)
    old_box = 5 if over[0] == "b" else 0
    page.get_by_role("button", name="En fait, j’avais juste").click()
    c = page.evaluate(CARDS)[over]
    want = IN_DAYS(page, [3, 90][old_box == 5])
    check(c["due"] == want and c["ok"] == cards[over]["ok"] + 1 and c["ko"] == cards[over]["ko"], f"« En fait, j'avais juste » : reprogrammée comme une bonne réponse ({c})")
    right = []
    while page.locator(".count").inner_text() != "9 / 10":
        n = page.locator(".count").inner_text()
        right.append(answer(page))
        page.wait_for_function("(n) => document.querySelector('.count').textContent !== n", arg=n)
        if page.locator(".verdict").count(): page.wait_for_function("!document.querySelector('.verdict')")
    now = page.evaluate(CARDS)
    check(all(now[k]["due"] == IN_DAYS(page, 90 if k[0] == "b" else 3) for k in right), "bonnes réponses : 1 → 3 jours, et 90 jours au plus")
    check(answer(page) == wrong, "la carte ratée revient en fin de séance")
    page.get_by_text("Rappels terminés").wait_for()
    check(page.evaluate(CARDS)[wrong]["due"] == days[1], "la seconde chance ne change pas la date")
    check("9 sur 10 du premier coup" in page.inner_text("main") and "5 cartes attendent encore" in page.inner_text("main"), "bilan de la séance")
    page.screenshot(path=f"{SHOTS}/r5-bilan.png")
    page.get_by_role("link", name="Retour à l’accueil").click(); page.locator(".review-done").wait_for()
    check(banner.count() == 0 and "En revoir plus (5)" in page.inner_text("main"), "accueil : maximum atteint, bouton remplacé par une ligne discrète")
    page.screenshot(path=f"{SHOTS}/r6-accueil-fini.png")
    modes = page.evaluate("['sA', 'sB'].flatMap(id => revi.store.sessionsOf(id)).map(s => [s.mode, s.ok, s.ko])")
    check(len(modes) == 2 and all(m[0] == "review" for m in modes) and sum(m[1] + m[2] for m in modes) == 11, f"séance enregistrée dans chaque série ({modes})")
    page.get_by_role("link", name="En revoir plus").click()
    page.get_by_role("button", name="Continuer (5)").click()
    answer(page, skip=True)
    check("On la revoit bientôt" in page.inner_text("main") and page.locator(".count").inner_text() == "0 / 5", "« Continuer » dépasse le maximum, « Je ne sais pas » compte comme une erreur")

    # ---------- Étapes, Apprendre et remise à zéro ----------
    steps = []
    for box in range(6):
        page.evaluate("(b) => revi.store.recordReview('sA', 'a0', true, b)", box)
        due = page.evaluate(CARDS)["a0"]["due"]
        steps.append(next(n for n in [1, 3, 7, 16, 35, 90] if IN_DAYS(page, n) == due))
    check(steps == [3, 7, 16, 35, 90, 90], f"intervalles qui s'allongent ({steps})")
    page.evaluate("revi.store.recordAnswer('sA', 'a16', true, 2)")
    c = page.evaluate(CARDS)["a16"]
    check(c["due"] == days[1] and c["box"] == 0, "une carte maîtrisée dans Apprendre revient demain")
    page.evaluate("revi.store.resetLearn('sA')")
    check(not any("due" in v for k, v in page.evaluate(CARDS).items() if k[0] == "a"), "« Recommencer l'apprentissage » retire les cartes des rappels")
    check(not page.errors, f"rappels sans erreur JavaScript {page.errors[:3]}")
    page.context.close(); stop()

def cloud_checks(b):
    """Vrai SDK Firestore, serveur injoignable : les écritures passent et n'arrivent dans store.state qu'après coup."""
    url, stop = make_site(CONFIG_LOCAL)
    page = open_page(b, url, service_workers="block")
    page.context.route("**/*.googleapis.com/**", lambda r: r.abort())  # sinon le faux projet est refusé et les écritures annulées
    o = page.evaluate("""async () => {
      const cloud = await import('/js/cloud.js'); const { store } = await import('/js/store.js');
      cloud.initCloud({ apiKey: 'AIzaFake000000000000000000000000000', authDomain: 'x.firebaseapp.com', projectId: 'revi-rev-test', appId: '1:1:web:1' });
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      store.useBackend(new cloud.CloudBackend({ uid: 'u-rev' }, (e) => { window.__err = String(e); }), { ready: false });
      for (let i = 0; i < 40 && !store.state.ready; i++) await wait(100);
      for (const s of ['x', 'y', 'z']) {
        const ids = Array.from({ length: 8 }, (_, i) => s + i);
        store.backend.apply('sets', s, { title: s, cards: Object.fromEntries(ids.map((c, i) => [c, { term: c, definition: c, order: i }])) });
        store.backend.apply('progress', s, { cards: Object.fromEntries(ids.map((c, i) => [c, { lvl: 2, ok: 1, last: 100 + i }])) });
      }
      await wait(500);
      const dues = () => Object.values(store.state.progress).flatMap((p) => Object.values(p.cards).map((c) => c.due));
      const out = { cache: dues().filter(Boolean).length };
      store.state.fromCache = false; store.planReviews(); // comme après la réponse du serveur
      await wait(500);
      store.state.fromCache = false; store.planReviews();
      await wait(300);
      const n = {}; dues().forEach((d) => { n[d] = (n[d] || 0) + 1; });
      out.spread = Object.keys(n).sort().map((d) => n[d]);
      store.recordReview('x', 'x0', false, 3); store.resetLearn('y'); await wait(300);
      out.x0 = store.cardProgress('x', 'x0'); out.y0 = store.cardProgress('y', 'y0');
      out.err = window.__err || null;
      return out;
    }""")
    check(o["cache"] == 0, "compte : rien n'est programmé tant que le serveur n'a pas répondu")
    check(o["spread"] == [10, 10, 4], f"compte : étalement identique avec des écritures différées ({o['spread']})")
    check(o["x0"]["box"] == 0 and o["x0"]["ko"] == 1 and "due" not in o["y0"] and not o["err"], "compte : rappel enregistré, remise à zéro, aucune erreur Firestore")
    page.context.close(); stop()

with sync_playwright() as p:
    b = p.chromium.launch()
    for f in (update_checks, review_checks, cloud_checks): f(b)
    b.close()
print("\n=== BILAN ===")
print("Tout est bon." if not problems else "\n".join(problems))
sys.exit(1 if problems else 0)
