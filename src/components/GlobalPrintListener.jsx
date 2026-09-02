import { useEffect } from "react";

export default function GlobalPrintListener() {
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Intercept Ctrl + P (Windows/Linux) or Cmd + P (Mac)
      if ((e.ctrlKey || e.metaKey) && (e.key === "p" || e.key === "P")) {
        e.preventDefault();

        const isVisible = (elem) => {
          if (!elem) return false;
          const rect = elem.getBoundingClientRect();
          const style = window.getComputedStyle(elem);
          return (
            rect.width > 0 &&
            rect.height > 0 &&
            style.display !== "none" &&
            style.visibility !== "hidden"
          );
        };

        // 1. Check inside active Modals / Dialogs first
        const modals = document.querySelectorAll(
          '.fixed, [role="dialog"], [class*="modal"], [class*="Modal"]'
        );
        for (const modal of Array.from(modals)) {
          if (isVisible(modal)) {
            const modalPrintBtn =
              modal.querySelector('button[data-print-btn="true"]:not([disabled])') ||
              modal.querySelector('button[type="submit"]:not([disabled])') ||
              Array.from(modal.querySelectorAll('button:not([disabled])')).find((btn) => {
                const txt = (btn.textContent || "").toLowerCase();
                const title = (btn.getAttribute("title") || "").toLowerCase();
                return txt.includes("print") || txt.includes("save") || title.includes("print");
              });

            if (modalPrintBtn && isVisible(modalPrintBtn)) {
              modalPrintBtn.click();
              return;
            }
          }
        }

        // 2. Search main page for explicitly tagged [data-print-btn="true"]
        const explicitBtn = document.querySelector('button[data-print-btn="true"]:not([disabled])');
        if (explicitBtn && isVisible(explicitBtn)) {
          explicitBtn.click();
          return;
        }

        // 3. Search main page for any visible button containing print text, aria-label, title, or printer icon
        const allButtons = Array.from(
          document.querySelectorAll('button:not([disabled]), a[role="button"]:not([disabled])')
        );
        const printBtn = allButtons.find((btn) => {
          if (!isVisible(btn)) return false;
          const txt = (btn.textContent || "").toLowerCase();
          const title = (btn.getAttribute("title") || "").toLowerCase();
          const aria = (btn.getAttribute("aria-label") || "").toLowerCase();

          return (
            txt.includes("save & print") ||
            txt.includes("save and print") ||
            txt.includes("print prescription") ||
            txt.includes("print certificate") ||
            txt.includes("print bill") ||
            txt.includes("discharge & print") ||
            txt.includes("update & print") ||
            txt.includes("print") ||
            title.includes("print") ||
            aria.includes("print")
          );
        });

        if (printBtn) {
          printBtn.click();
          return;
        }

        // 4. Fallback if no custom print button found: trigger standard window.print()
        window.print();
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, []);

  return null;
}
