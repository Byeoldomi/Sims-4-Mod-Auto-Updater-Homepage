/**
 * 심즈4 모드 자동 업데이터 공식 웹사이트 기본 인터랙션 스크립트
 * - 상단 고정(Sticky) 글래스 헤더 스크롤 상태 감지
 * - 중앙 앵커 링크 스크롤 스파이(Scroll Spy) 활성화
 * - 모바일 반응형 드로어 메뉴 열기/닫기
 */
document.addEventListener("DOMContentLoaded", () => {
  const siteHeader = document.getElementById("siteHeader");
  const mobileMenuToggle = document.getElementById("mobileMenuToggle");
  const mainNav = document.getElementById("mainNav");
  const navLinks = document.querySelectorAll('.main-nav .nav-link[href^="#"]');

  // 1. 스크롤 시 Sticky 헤더 글래스 그림자 강조
  const updateHeaderScrollState = () => {
    if (!siteHeader) return;
    if (window.scrollY > 16) {
      siteHeader.classList.add("is-scrolled");
    } else {
      siteHeader.classList.remove("is-scrolled");
    }
  };

  window.addEventListener("scroll", updateHeaderScrollState, { passive: true });
  updateHeaderScrollState();

  // 2. 모바일 메뉴 토글
  if (mobileMenuToggle && mainNav) {
    mobileMenuToggle.addEventListener("click", () => {
      const isOpen = mainNav.classList.toggle("is-open");
      mobileMenuToggle.setAttribute("aria-expanded", String(isOpen));
      mobileMenuToggle.setAttribute("aria-label", isOpen ? "메뉴 닫기" : "메뉴 열기");
    });

    // 메뉴 항목 클릭 시 모바일 메뉴 닫기
    mainNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mainNav.classList.remove("is-open");
        mobileMenuToggle.setAttribute("aria-expanded", "false");
        mobileMenuToggle.setAttribute("aria-label", "메뉴 열기");
      });
    });
  }

  // 3. 앵커 섹션 스크롤 스파이 (현재 보고 있는 섹션 메뉴 활성화)
  const sections = Array.from(navLinks)
    .map((link) => {
      const targetId = link.getAttribute("href");
      return targetId ? document.querySelector(targetId) : null;
    })
    .filter(Boolean);

  if (sections.length > 0) {
    const onScrollSpy = () => {
      const scrollPosition = window.scrollY + 140;
      let currentSectionId = sections[0].id;

      for (const section of sections) {
        if (section.offsetTop <= scrollPosition) {
          currentSectionId = section.id;
        }
      }

      navLinks.forEach((link) => {
        const isMatch = link.getAttribute("href") === `#${currentSectionId}`;
        link.classList.toggle("is-active", isMatch);
      });
    };

    window.addEventListener("scroll", onScrollSpy, { passive: true });
    onScrollSpy();
  }

  // 4. SHA-256 해시값 클립보드 복사 및 '복사됨' 피드백 (히어로 & 업데이트 노트 아카이브 공통)
  const fallbackCopyText = (text) => {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const succeeded = document.execCommand("copy");
    document.body.removeChild(textarea);
    return succeeded;
  };

  const attachCopyBehavior = (button, getHashText) => {
    if (!button) return;
    const copyBtnText = button.querySelector(".copy-btn-text");
    let copyResetTimer = null;

    const setCopiedState = () => {
      button.classList.add("is-copied");
      if (copyBtnText) {
        copyBtnText.textContent = "복사됨";
      }

      if (copyResetTimer) {
        clearTimeout(copyResetTimer);
      }

      copyResetTimer = setTimeout(() => {
        button.classList.remove("is-copied");
        if (copyBtnText) {
          copyBtnText.textContent = "복사";
        }
      }, 2000);
    };

    button.addEventListener("click", async () => {
      const hashText = getHashText();
      if (!hashText) return;

      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(hashText);
          setCopiedState();
        } else if (fallbackCopyText(hashText)) {
          setCopiedState();
        }
      } catch {
        if (fallbackCopyText(hashText)) {
          setCopiedState();
        }
      }
    });
  };

  const copyHashBtn = document.getElementById("copyHashBtn");
  const sha256HashValue = document.getElementById("sha256HashValue");

  if (copyHashBtn && sha256HashValue) {
    attachCopyBehavior(copyHashBtn, () =>
      sha256HashValue.textContent ? sha256HashValue.textContent.trim() : ""
    );
  }

  document.querySelectorAll("[data-copy-hash]").forEach((button) => {
    attachCopyBehavior(button, () => (button.dataset.copyHash || "").trim());
  });

  // 5. 지원 모드 목록 실시간 검색, 상태 필터링 및 2열 4줄(페이지당 8개) 페이지네이션
  const modSearchInput = document.getElementById("modSearchInput");
  const modFilterButtons = document.querySelectorAll(".mods-filter-btn");
  const modCards = Array.from(document.querySelectorAll("#modsGrid .mod-item-card"));
  const modsEmptyState = document.getElementById("modsEmptyState");
  const resetModsFilterBtn = document.getElementById("resetModsFilterBtn");
  const modsPagination = document.getElementById("modsPagination");

  if (modCards.length > 0) {
    const ITEMS_PER_PAGE = 8;
    const PAGES_PER_GROUP = 10;
    let activeFilter = "all";
    let currentPage = 1;

    const renderModsPagination = (totalItems, totalPages) => {
      if (!modsPagination) return;

      if (totalItems <= ITEMS_PER_PAGE) {
        modsPagination.hidden = true;
        modsPagination.innerHTML = "";
        return;
      }

      modsPagination.hidden = false;
      modsPagination.innerHTML = "";

      const currentGroup = Math.floor((currentPage - 1) / PAGES_PER_GROUP);
      const startPage = currentGroup * PAGES_PER_GROUP + 1;
      const endPage = Math.min(startPage + PAGES_PER_GROUP - 1, totalPages);

      const createNavButton = (label, targetPage, disabled, ariaLabel) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sim-btn mods-page-nav-btn";
        btn.textContent = label;
        btn.disabled = disabled;
        btn.setAttribute("aria-label", ariaLabel);
        if (!disabled) {
          btn.addEventListener("click", () => {
            currentPage = targetPage;
            applyModFilters();
          });
        }
        return btn;
      };

      modsPagination.appendChild(
        createNavButton("이전", startPage - 1, startPage <= 1, "이전 10페이지")
      );

      for (let page = startPage; page <= endPage; page += 1) {
        const pageBtn = document.createElement("button");
        pageBtn.type = "button";
        pageBtn.className = "sim-btn mods-page-btn";
        if (page === currentPage) {
          pageBtn.classList.add("is-active");
          pageBtn.setAttribute("aria-current", "page");
        }
        pageBtn.textContent = String(page);
        pageBtn.setAttribute("aria-label", `${page}페이지`);
        pageBtn.addEventListener("click", () => {
          if (currentPage === page) return;
          currentPage = page;
          applyModFilters();
        });
        modsPagination.appendChild(pageBtn);
      }

      modsPagination.appendChild(
        createNavButton("다음", endPage + 1, endPage >= totalPages, "다음 10페이지")
      );
    };

    const applyModFilters = () => {
      const query = modSearchInput ? modSearchInput.value.trim().toLowerCase() : "";

      const matchedCards = modCards.filter((card) => {
        const status = card.dataset.status || "";
        const searchSource = `${card.dataset.search || ""} ${card.textContent || ""}`.toLowerCase();

        const matchesStatus = activeFilter === "all" || status === activeFilter;
        const matchesQuery = query === "" || searchSource.includes(query);
        return matchesStatus && matchesQuery;
      });

      const totalPages = Math.max(1, Math.ceil(matchedCards.length / ITEMS_PER_PAGE));
      if (currentPage > totalPages) {
        currentPage = totalPages;
      }
      if (currentPage < 1) {
        currentPage = 1;
      }

      const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
      const endIndex = startIndex + ITEMS_PER_PAGE;

      modCards.forEach((card) => {
        card.hidden = true;
      });

      matchedCards.slice(startIndex, endIndex).forEach((card) => {
        card.hidden = false;
      });

      if (modsEmptyState) {
        modsEmptyState.hidden = matchedCards.length > 0;
      }

      renderModsPagination(matchedCards.length, totalPages);
    };

    if (modSearchInput) {
      modSearchInput.addEventListener("input", () => {
        currentPage = 1;
        applyModFilters();
      });
    }

    modFilterButtons.forEach((button) => {
      button.addEventListener("click", () => {
        activeFilter = button.dataset.filter || "all";
        currentPage = 1;
        modFilterButtons.forEach((btn) => {
          const isSelected = btn === button;
          btn.classList.toggle("is-active", isSelected);
          btn.setAttribute("aria-selected", String(isSelected));
        });
        applyModFilters();
      });
    });

    if (resetModsFilterBtn) {
      resetModsFilterBtn.addEventListener("click", () => {
        activeFilter = "all";
        currentPage = 1;
        if (modSearchInput) {
          modSearchInput.value = "";
        }
        modFilterButtons.forEach((btn) => {
          const isAll = btn.dataset.filter === "all";
          btn.classList.toggle("is-active", isAll);
          btn.setAttribute("aria-selected", String(isAll));
        });
        applyModFilters();
        if (modSearchInput) {
          modSearchInput.focus();
        }
      });
    }

    applyModFilters();
  }

  // 6. 자주 묻는 질문(FAQ) 글래스모피즘 아코디언 토글
  const faqCards = document.querySelectorAll(".faq-accordion-card");

  faqCards.forEach((card) => {
    const trigger = card.querySelector(".faq-trigger");
    if (!trigger) return;

    trigger.addEventListener("click", () => {
      const willOpen = !card.classList.contains("is-open");
      card.classList.toggle("is-open", willOpen);
      trigger.setAttribute("aria-expanded", String(willOpen));
    });
  });

  // 7. 업데이트 노트 아카이브 버전 그룹(예: 0.1.0 ~ 0.1.9 -> 0.1.0 탭) 필터링
  const versionJumpButtons = document.querySelectorAll(".version-jump-btn");
  const timelineItems = document.querySelectorAll("#releaseTimeline .timeline-item");

  const normalizeVersionGroup = (rawValue) => {
    const trimmed = (rawValue || "").trim();
    if (!trimmed || trimmed === "all") return "all";
    const match = trimmed.match(/v?(\d+)\.(\d+)/i);
    return match ? `${match[1]}.${match[2]}.0` : trimmed;
  };

  const getItemVersionGroup = (item) => {
    if (item.dataset.versionGroup) {
      return normalizeVersionGroup(item.dataset.versionGroup);
    }
    const versionHeading = item.querySelector(".release-version-number");
    const versionText = versionHeading ? versionHeading.textContent : "";
    const textMatch = versionText.match(/v?(\d+)\.(\d+)(?:\.(\d+))?/i);
    if (textMatch) {
      return `${textMatch[1]}.${textMatch[2]}.0`;
    }
    const idMatch = (item.id || "").match(/ver-(\d+)-(\d+)/i);
    if (idMatch) {
      return `${idMatch[1]}.${idMatch[2]}.0`;
    }
    return "";
  };

  if (versionJumpButtons.length > 0 && timelineItems.length > 0) {
    const applyVersionGroupFilter = (rawGroup) => {
      const targetGroup = normalizeVersionGroup(rawGroup);

      timelineItems.forEach((item) => {
        item.classList.remove("is-highlighted");
        if (targetGroup === "all") {
          item.hidden = false;
          return;
        }
        const itemGroup = getItemVersionGroup(item);
        item.hidden = itemGroup !== targetGroup;
      });
    };

    versionJumpButtons.forEach((button) => {
      button.addEventListener("click", (event) => {
        event.preventDefault();
        const targetGroup = button.dataset.versionGroup || button.dataset.versionTarget || "all";

        versionJumpButtons.forEach((btn) => {
          const isSelected = btn === button;
          btn.classList.toggle("is-active", isSelected);
          btn.setAttribute("aria-selected", String(isSelected));
        });

        applyVersionGroupFilter(targetGroup);
      });
    });
  }
});
