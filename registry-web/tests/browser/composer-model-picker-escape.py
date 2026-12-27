"""W590 真实浏览器回归：ComposerModelPicker 的 Escape / Enter 键盘序列。

由 tests/browser/run-composer-model-picker-escape.mjs 用 esbuild 打包真实组件夹具后调用：
    python tests/browser/composer-model-picker-escape.py file:///.../fixture.html

覆盖（真实键盘事件，Chromium via system Chrome + Playwright）：
  A. 搜索非空 → 第一次 Esc 只清空搜索，面板保持打开、焦点留在搜索框（W590 回归点）
  B. 搜索为空 → Esc 关闭面板、节点从 DOM 卸载、焦点回到 trigger
  C. Enter → 重新打开
  D. 人为把退场动画时长设成 60s（模拟 Desktop/Electron 上 Presence 等不到 animationend）→
     关闭仍必须立即卸载节点（W580 §2.2 回归点）
  E. 在 D 的慢退场动画下再走一遍 非空 Esc 清空 → 空 Esc 关闭 + 卸载
"""
import sys
from playwright.sync_api import sync_playwright

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

URL = sys.argv[1]
PANEL = '[data-slot="composer-model-panel"]'
TRIGGER = '[data-slot="composer-model-trigger"]'
SEARCH = 'input[role="searchbox"]'
ROW = '[data-slot="composer-model-row"]'

results = []


def check(name, cond, detail=None):
    ok = bool(cond)
    results.append((name, ok))
    line = ("PASS " if ok else "FAIL ") + name
    if detail is not None and (not ok or detail != ""):
        line += "  :: " + str(detail)
    print(line, flush=True)


def active(page):
    return page.evaluate(
        """() => { const a = document.activeElement; if (!a) return '';
        return a.getAttribute('data-slot') || a.getAttribute('aria-label') || a.tagName; }"""
    )


def panel_count(page):
    return page.locator(PANEL).count()


def open_count(page):
    return page.locator(f'{PANEL}[data-state="open"]').count()


def search_value(page):
    loc = page.locator(SEARCH)
    return loc.first.input_value() if loc.count() else None


def rows(page):
    return page.locator(ROW).count()


def wait(ms):
    return ms


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome", headless=True, args=["--no-sandbox"])
        page = browser.new_page(viewport={"width": 1100, "height": 760})
        page.on("pageerror", lambda e: print("PAGEERROR", e))
        page.goto(URL)
        page.wait_for_selector(TRIGGER, timeout=15000)

        # 打开
        page.locator(TRIGGER).click()
        page.wait_for_timeout(250)
        check("open: panel opens on trigger click", open_count(page) == 1, f"panel={panel_count(page)} open={open_count(page)}")

        # 聚焦 + 输入（真实按键）
        page.locator(SEARCH).click()
        page.keyboard.type("deepseek", delay=15)
        page.wait_for_timeout(250)
        check("search: typed query filters rows", search_value(page) == "deepseek" and rows(page) == 2, f"value={search_value(page)!r} rows={rows(page)}")

        # A. 非空搜索 → 第一次 Esc 只清空（W590 核心回归）
        page.keyboard.press("Escape")
        page.wait_for_timeout(350)
        a_open = open_count(page) == 1
        check("A1 non-empty Esc keeps panel open", a_open, f"panel={panel_count(page)} open={open_count(page)} data_state={page.evaluate('''() => [...document.querySelectorAll('[data-slot=\"composer-model-panel\"]')].map(e => e.getAttribute('data-state'))''')}")
        check("A2 non-empty Esc clears search", search_value(page) == "", f"value={search_value(page)!r}")
        check("A3 focus stays in search input after clear", active(page) == "搜索模型", f"active={active(page)!r}")
        check("A4 rows restored after clear", rows(page) == 4, f"rows={rows(page)}")

        # B. 空搜索 → Esc 关闭 + 卸载 + 焦点回 trigger
        if panel_count(page) == 0:
            # 修复前：A 已经关掉了面板，先重新打开，再验证空搜索 Esc 路径
            page.locator(TRIGGER).click()
            page.wait_for_timeout(250)
        page.keyboard.press("Escape")
        page.wait_for_timeout(450)
        check("B1 empty Esc closes & unmounts panel", panel_count(page) == 0, f"panel={panel_count(page)}")
        check("B2 focus returns to trigger", active(page) == "composer-model-trigger", f"active={active(page)!r}")

        # C. Enter 重新打开
        page.keyboard.press("Enter")
        page.wait_for_timeout(300)
        check("C Enter on trigger reopens panel", open_count(page) == 1, f"open={open_count(page)} panel={panel_count(page)}")

        # D. 人为让退场动画长时间不结束（模拟 Desktop/Electron 上 Presence 等不到 animationend）
        page.add_style_tag(
            content=(
                "@keyframes w590-exit { to { opacity: 0 } }\n"
                '[data-slot="composer-model-panel"][data-state="closed"] { animation: w590-exit 60s linear; }'
            )
        )
        if active(page) != "搜索模型":
            page.locator(SEARCH).click()
        page.keyboard.press("Escape")
        page.wait_for_timeout(500)
        check("D1 slow exit animation still unmounts immediately after Esc", panel_count(page) == 0, f"panel={panel_count(page)} data_state={page.evaluate('''() => [...document.querySelectorAll('[data-slot=\"composer-model-panel\"]')].map(e => e.getAttribute('data-state'))''')}")
        check("D2 focus returns to trigger with slow exit animation", active(page) == "composer-model-trigger", f"active={active(page)!r}")

        # E. 慢退场动画下再走一遍 非空清空 → 空搜索关闭/卸载
        page.keyboard.press("Enter")
        page.wait_for_timeout(300)
        page.locator(SEARCH).click()
        page.keyboard.type("qa-model", delay=15)
        page.wait_for_timeout(200)
        page.keyboard.press("Escape")
        page.wait_for_timeout(350)
        check("E1 non-empty Esc clears only (slow exit)", open_count(page) == 1 and search_value(page) == "", f"open={open_count(page)} value={search_value(page)!r}")
        check("E2 focus stays in search input (slow exit)", active(page) == "搜索模型", f"active={active(page)!r}")
        page.keyboard.press("Escape")
        page.wait_for_timeout(450)
        check("E3 second Esc closes & unmounts (slow exit)", panel_count(page) == 0, f"panel={panel_count(page)}")
        check("E4 focus returns to trigger (slow exit)", active(page) == "composer-model-trigger", f"active={active(page)!r}")

        browser.close()

    failed = [name for name, ok in results if not ok]
    print(f"\n{len(results) - len(failed)}/{len(results)} checks passed")
    if failed:
        print("FAILED:", ", ".join(failed))
        sys.exit(1)
    print("BROWSER TEST PASSED")
    sys.exit(0)


if __name__ == "__main__":
    main()
