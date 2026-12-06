const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const menuToggle = document.querySelector<HTMLButtonElement>(".menu-toggle");
const navigation = document.querySelector<HTMLElement>("#primary-navigation");

menuToggle?.addEventListener("click", () => {
  const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isExpanded));
  navigation?.classList.toggle("is-open", !isExpanded);
});

if (navigation) {
  navigation.querySelectorAll<HTMLAnchorElement>("a").forEach((link) => {
    link.addEventListener("click", () => {
      menuToggle?.setAttribute("aria-expanded", "false");
      navigation.classList.remove("is-open");
    });
  });
}

try {
  if (!reducedMotion.matches && !sessionStorage.getItem("veriops-intro-seen")) {
    document.documentElement.classList.add("play-rebuild");
    sessionStorage.setItem("veriops-intro-seen", "true");
    window.setTimeout(() => document.documentElement.classList.remove("play-rebuild"), 5200);
  }
} catch (error) {
  console.warn("The one-time hero animation could not access session storage.", error);
}

const revealTargets = document.querySelectorAll<HTMLElement>(
  ".decision-intro, .decision-map, .question-list li, .strategy-row, .service-item, .industry-row, .about-heading, .about-copy, .founder-profile, .final-cta > div, .contact-copy, .contact-form",
);

if ("IntersectionObserver" in window && !reducedMotion.matches) {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -32px 0px" },
  );
  revealTargets.forEach((target) => {
    target.classList.add("reveal-on-scroll");
    revealObserver.observe(target);
  });
} else {
  revealTargets.forEach((target) => target.classList.add("is-visible"));
}

const contactForm = document.querySelector<HTMLFormElement>("[data-contact-form]");
const formStatus = document.querySelector<HTMLElement>("[data-form-status]");
const submitButton = contactForm?.querySelector<HTMLButtonElement>("[type=submit]");
const contactResult = new URLSearchParams(window.location.search).get("contact");

if (formStatus && contactResult === "sent") {
  formStatus.textContent = "Thank you. Your message has been sent.";
  formStatus.classList.add("is-success");
} else if (formStatus && contactResult === "error") {
  formStatus.textContent = "Your message could not be sent. Please email rakesh@veriops.in.";
  formStatus.classList.add("is-error");
}

contactForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!contactForm.reportValidity() || !formStatus || !submitButton) return;

  submitButton.disabled = true;
  formStatus.textContent = "Sending your message…";
  formStatus.classList.remove("is-error", "is-success");

  try {
    const response = await fetch(contactForm.action, {
      method: "POST",
      body: new FormData(contactForm),
      headers: { Accept: "application/json" },
    });
    const result: { message?: string } = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Your message could not be sent. Please email rakesh@veriops.in.");
    }

    contactForm.reset();
    formStatus.textContent = result.message || "Thank you. Your message has been sent.";
    formStatus.classList.add("is-success");
  } catch (error) {
    formStatus.textContent =
      error instanceof TypeError && error.message === "Failed to fetch"
        ? "We couldn't reach the contact service. Please email rakesh@veriops.in."
        : error instanceof Error
          ? error.message
          : "Your message could not be sent. Please email rakesh@veriops.in.";
    formStatus.classList.add("is-error");
  } finally {
    submitButton.disabled = false;
  }
});
