"""« ? » de chaque page : présent partout, bon texte, et sans effet sur la révision en cours.
Lancement : python3 tests/help.py (le script sert lui-même une copie de l'appli)."""
import os, sys, tempfile
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _site import make_site, CONFIG_LOCAL, config_cloud
SHOTS = os.environ.get("REVI_SHOTS", os.path.join(tempfile.gettempdir(), "revi-shots")); os.makedirs(SHOTS, exist_ok=True)
problems = []

def check(cond, msg):
    print(("ok: " if cond else "ÉCHEC: ") + msg)
    if not cond: problems.append(msg)

DATA = """() => {
  localStorage.setItem('revi.theme', '"light"');
  const cards = Object.fromEntries(Array.from({ length: 8 }, (_, i) => ['c' + i, { term: 'terme ' + i, definition: 'réponse ' + i, order: i, starred: false }]));
  localStorage.setItem('revi.data.v1', JSON.stringify({ folders: { f1: { name: 'Allemand' } }, sets: { sA: { title: 'Verbes', folder: 'Allemand', cards, createdAt: 1, updatedAt: 1 } }, progress: {} }));
}"""
PAGES = [("#/", "home"), ("#/new", "editor"), ("#/import", "editor"), ("#/settings", "settings"), ("#/donnees", "data"), ("#/review", "review"), ("#/folder/Allemand", "folder"),
         ("#/folder/Absent", "folder"), ("#/set/sA", "set"), ("#/set/absent", "set"), ("#/set/sA/edit", "editor"), ("#/set/sA/cards", "cards"),
         ("#/set/sA/learn", "learn"), ("#/set/sA/test", "test"), ("#/set/sA/match", "match")]
HELP = "import('./js/help.js').then(m => Object.fromEntries(Object.entries(m.HELP).map(([k, v]) => [k, [v.title, v.items.length]])))"
BTN = "Aide sur cette page"
plain = lambda s: s.replace("\u00a0", " ")

def opens(page, key, titles, label):
    btn = page.get_by_role("button", name=BTN)
    if btn.count() != 1: check(False, f"{label} : un seul « ? » ({btn.count()})"); return
    box = btn.bounding_box()
    btn.click()
    title = plain(page.locator("dialog h2").inner_text())
    check(title == titles[key][0] and page.locator("dialog .help li").count() == titles[key][1], f"{label} : aide « {title} »")
    check(box["x"] >= 0 and box["x"] + box["width"] <= page.viewport_size["width"] and page.evaluate("document.documentElement.scrollWidth <= innerWidth"), f"{label} : rien ne déborde")
    page.screenshot(path=f"{SHOTS}/h-{key}.png")
    page.get_by_role("button", name="Compris").click()
    check(page.locator("dialog").count() == 0, f"{label} : « Compris » ferme l'aide")

with sync_playwright() as p:
    b = p.chromium.launch()
    url, stop = make_site(CONFIG_LOCAL)
    ctx = b.new_context(viewport={"width": 360, "height": 740}, locale="fr-FR", service_workers="block")
    page = ctx.new_page(); errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    ready = "window.revi && revi.store.state.ready"
    page.goto(url); page.wait_for_function(ready)
    page.evaluate(DATA); page.reload(); page.wait_for_function(ready)
    if page.locator("dialog").count(): page.get_by_role("button", name="Compris").click()
    titles = page.evaluate(HELP)
    check(all(2 <= n <= 5 for _, n in titles.values()), "deux à cinq points par page")
    check(set(titles) == {k for _, k in PAGES} | {"gate", "denied"}, "chaque texte d'aide correspond à une page testée")
    for path, key in PAGES:
        page.evaluate("p => { location.hash = p }", path); page.wait_for_timeout(250)
        opens(page, key, titles, path)

    # Raccourcis clavier : sans effet derrière l'aide
    page.evaluate("location.hash = '#/set/sA/cards'"); page.wait_for_timeout(250)
    page.get_by_role("button", name=BTN).click()
    page.keyboard.press("ArrowRight"); page.keyboard.press("s")
    page.keyboard.press("Escape"); page.wait_for_timeout(250)
    check(page.locator("dialog").count() == 0 and "Sues 0" in page.inner_text("main") and page.get_by_role("button", name="Ajouter une étoile").count() > 0, "Cartes : les flèches et S n'agissent pas derrière l'aide")
    page.keyboard.press("ArrowRight"); page.wait_for_timeout(300)
    check("Sues 1" in page.inner_text("main"), "Cartes : les raccourcis reprennent une fois l'aide fermée")
    # Réponse écrite en cours : conservée, et le champ reste actif
    page.evaluate("localStorage.setItem('revi.opts.learn', JSON.stringify({ types: 'written' }))")
    page.evaluate("location.hash = '#/set/sA/learn'"); page.wait_for_timeout(300)
    page.locator("main input[type=text]").fill("abc")
    page.get_by_role("button", name=BTN).click(); page.get_by_role("button", name="Compris").click()
    page.keyboard.type("d")
    check(page.locator("main input[type=text]").input_value() == "abcd", "Apprendre : la réponse en cours est conservée")
    # Associer : pas d'aide pendant la partie
    page.evaluate("location.hash = '#/set/sA/match'"); page.wait_for_timeout(250)
    page.get_by_role("button", name="Commencer").click()
    check(page.get_by_role("button", name=BTN).count() == 0, "Associer : pas de « ? » pendant la partie")
    check(not errs, f"aucune erreur JavaScript {errs[:3]}")
    ctx.close(); stop()

    url, stop = make_site(config_cloud(require_login=True))
    ctx = b.new_context(viewport={"width": 360, "height": 740}, service_workers="block"); page = ctx.new_page()
    page.goto(url); page.get_by_role("heading", name="Connectez-vous").wait_for(timeout=15000)
    opens(page, "gate", titles, "connexion")
    page.evaluate("revi.store.set({ user: { uid: 'u1', email: 'inconnu@exemple.fr' }, accessDenied: true, ready: true })"); page.wait_for_timeout(300)
    opens(page, "denied", titles, "compte refusé")
    ctx.close(); stop(); b.close()

print("\n" + ("Tout est bon." if not problems else f"{len(problems)} problème(s)"))
sys.exit(bool(problems))
