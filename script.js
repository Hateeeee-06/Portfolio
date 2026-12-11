document.addEventListener("DOMContentLoaded", () => {
  /* ========================================================================
     CONFIG
     Create a free form at https://formspree.io, then paste your endpoint here.
     The destination email is set in the Formspree dashboard, so it never
     appears in your public code.
     ======================================================================== */
  const FORM_ENDPOINT = "https://formspree.io/f/xrpkpezv";

  /* ========================================================================
     1. Jumping Nav Background Pill & Scroll Spy
     ======================================================================== */
  const navLinksContainer = document.getElementById("navLinks");
  const navIndicator = document.getElementById("navIndicator");
  const navItems = Array.from(document.querySelectorAll(".nav-item"));
  const sections = Array.from(document.querySelectorAll("section[id]"));

  let activeItem = navItems[0];
  let pointerInsideNav = false;

  function moveIndicatorTo(targetEl) {
    if (!targetEl || !navIndicator || !navLinksContainer) return;

    const parentRect = navLinksContainer.getBoundingClientRect();
    const targetRect = targetEl.getBoundingClientRect();

    // The container has a border, and absolutely positioned children are
    // measured from inside it, so subtract clientLeft/clientTop.
    const offsetLeft = targetRect.left - parentRect.left - navLinksContainer.clientLeft;
    const offsetTop = targetRect.top - parentRect.top - navLinksContainer.clientTop;

    navIndicator.style.width = `${targetRect.width}px`;
    navIndicator.style.height = `${targetRect.height}px`;
    navIndicator.style.transform = `translate(${offsetLeft}px, ${offsetTop}px)`;

    navItems.forEach((item) => {
      item.classList.toggle("is-highlighted", item === targetEl);
    });
  }

  function setActive(item) {
    activeItem = item;
    navItems.forEach((el) => {
      if (el === item) el.setAttribute("aria-current", "true");
      else el.removeAttribute("aria-current");
    });
  }

  // Jump background pill onto hovered/focused nav link
  navItems.forEach((item) => {
    item.addEventListener("mouseenter", () => moveIndicatorTo(item));
    item.addEventListener("focus", () => moveIndicatorTo(item));
    item.addEventListener("click", () => {
      setActive(item);
      moveIndicatorTo(item);
    });
  });

  // Snap pill back to the active section when focus leaves the nav
  navLinksContainer.addEventListener("focusout", (e) => {
    if (!navLinksContainer.contains(e.relatedTarget)) {
      moveIndicatorTo(activeItem);
    }
  });

  // Only real mouse pointers count as "hovering" (touch taps leave :hover stuck)
  navLinksContainer.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "mouse") pointerInsideNav = true;
  });
  navLinksContainer.addEventListener("pointerleave", () => {
    pointerInsideNav = false;
    moveIndicatorTo(activeItem);
  });

  // Track which section is currently in view while scrolling
  function updateActiveOnScroll() {
    const scrollPos = window.scrollY + 160;
    let currentSectionId = sections[0]?.id;

    for (const section of sections) {
      if (scrollPos >= section.offsetTop) {
        currentSectionId = section.id;
      }
    }

    // Highlight the last section when scrolled to the bottom of the page
    if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 24) {
      currentSectionId = sections[sections.length - 1]?.id;
    }

    const matchedNav = navItems.find((item) => item.dataset.section === currentSectionId);
    if (matchedNav && matchedNav !== activeItem) {
      setActive(matchedNav);
      if (!pointerInsideNav) {
        moveIndicatorTo(activeItem);
      }
    }
  }

  let scrollTicking = false;
  window.addEventListener(
    "scroll",
    () => {
      if (scrollTicking) return;
      scrollTicking = true;
      requestAnimationFrame(() => {
        updateActiveOnScroll();
        scrollTicking = false;
      });
    },
    { passive: true }
  );
  window.addEventListener("resize", () => moveIndicatorTo(activeItem));

  // Initial placement: sync with the real scroll position (reload mid-page, #hash)
  requestAnimationFrame(() => {
    updateActiveOnScroll();
    moveIndicatorTo(activeItem);
  });
  // Re-place once fonts finish loading so measurements are accurate
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => moveIndicatorTo(activeItem));
  }

  /* ========================================================================
     2. Gmail-Style Compose Modal Logic
     ======================================================================== */
  const openBtn = document.getElementById("openComposeBtn");
  const modal = document.getElementById("gmailModal");
  const header = document.getElementById("composeHeader");
  const minimizeBtn = document.getElementById("minimizeComposeBtn");
  const expandBtn = document.getElementById("expandComposeBtn");
  const closeBtn = document.getElementById("closeComposeBtn");
  const discardBtn = document.getElementById("discardComposeBtn");
  const form = document.getElementById("composeForm");
  const senderInput = document.getElementById("senderEmail");
  const subjectInput = document.getElementById("emailSubject");
  const messageInput = document.getElementById("emailMessage");
  const sendBtn = document.getElementById("sendEmailBtn");
  const composeTitle = document.getElementById("composeTitle");
  const toast = document.getElementById("gmailToast");
  const toastText = document.getElementById("toastText");
  const closeToastBtn = document.getElementById("closeToastBtn");

  let toastTimeout;

  function showToast(message) {
    toastText.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toast.classList.remove("show");
    }, 4000);
  }

  function openCompose() {
    modal.removeAttribute("inert"); // must happen before focusing inside
    modal.classList.add("open");
    modal.classList.remove("minimized");
    senderInput.focus();
  }

  function closeCompose() {
    const hadFocus = modal.contains(document.activeElement);
    modal.classList.remove("open", "minimized", "expanded");
    modal.setAttribute("inert", ""); // removes it from tab order and a11y tree
    if (hadFocus) openBtn.focus();
  }

  function resetForm() {
    form.reset();
    composeTitle.textContent = "New Message";
  }

  openBtn.addEventListener("click", openCompose);

  closeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    closeCompose();
  });

  minimizeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    modal.classList.remove("expanded");
    modal.classList.toggle("minimized");
  });

  expandBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    modal.classList.remove("minimized");
    modal.classList.toggle("expanded");
  });

  header.addEventListener("click", () => {
    if (modal.classList.contains("minimized")) {
      modal.classList.remove("minimized");
    } else if (!modal.classList.contains("expanded")) {
      modal.classList.add("minimized");
    }
  });

  subjectInput.addEventListener("input", () => {
    const val = subjectInput.value.trim();
    composeTitle.textContent = val || "New Message";
  });

  discardBtn.addEventListener("click", () => {
    resetForm();
    closeCompose();
    showToast("Draft discarded.");
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const sender = senderInput.value.trim();
    const subject = subjectInput.value.trim();
    const message = messageInput.value.trim();

    // Native `required` accepts whitespace-only input, so check trimmed values
    if (!sender || !subject || !message) {
      showToast("Please fill in every field.");
      (!sender ? senderInput : !subject ? subjectInput : messageInput).focus();
      return;
    }

    if (FORM_ENDPOINT.includes("YOUR_FORM_ID")) {
      showToast("Contact form isn't connected yet.");
      return;
    }

    sendBtn.disabled = true;
    showToast("Sending...");

    try {
      const data = new FormData(form); // includes the hidden honeypot field
      data.set("_subject", subject);

      const res = await fetch(FORM_ENDPOINT, {
        method: "POST",
        body: data,
        headers: { Accept: "application/json" },
      });

      if (!res.ok) throw new Error(`Request failed: ${res.status}`);

      resetForm();
      closeCompose();
      showToast("Message sent to Jham.");
    } catch (err) {
      console.error(err);
      showToast("Couldn't send your message. Please try again.");
    } finally {
      sendBtn.disabled = false;
    }
  });

  closeToastBtn.addEventListener("click", () => {
    toast.classList.remove("show");
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("open")) {
      closeCompose();
    }
  });
});