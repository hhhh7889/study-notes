(function () {
  "use strict";

  var root = document.documentElement;
  var themeToggle = document.getElementById("themeToggle");
  var themeStorageKey = "study-library-theme";

  function updateThemeControl() {
    if (!themeToggle) return;
    var isDark = root.dataset.theme === "dark";
    var label = isDark ? "切换到浅色模式" : "切换到深色模式";
    themeToggle.setAttribute("aria-label", label);
    themeToggle.title = label;
  }

  if (themeToggle) {
    updateThemeControl();
    themeToggle.addEventListener("click", function () {
      var next = root.dataset.theme === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      try {
        localStorage.setItem(themeStorageKey, next);
      } catch (error) {
        /* localStorage can be unavailable in private or file modes. */
      }
      updateThemeControl();
    });

    if (window.matchMedia) {
      var colorScheme = window.matchMedia("(prefers-color-scheme: dark)");
      var handleSchemeChange = function (event) {
        var saved = null;
        try {
          saved = localStorage.getItem(themeStorageKey);
        } catch (error) {
          saved = null;
        }
        if (!saved) {
          root.dataset.theme = event.matches ? "dark" : "light";
          updateThemeControl();
        }
      };
      if (typeof colorScheme.addEventListener === "function") {
        colorScheme.addEventListener("change", handleSchemeChange);
      } else if (typeof colorScheme.addListener === "function") {
        colorScheme.addListener(handleSchemeChange);
      }
    }
  }

  var cards = Array.prototype.slice.call(document.querySelectorAll(".doc-card"));
  var groupBlocks = Array.prototype.slice.call(document.querySelectorAll(".group-block"));
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll("[data-filter]"));
  var subjectLinks = Array.prototype.slice.call(document.querySelectorAll("[data-filter-link]"));
  var searchInput = document.getElementById("searchInput");
  var searchClear = document.getElementById("searchClear");
  var resultCount = document.getElementById("resultCount");
  var emptyState = document.getElementById("emptyState");
  var emptyTitle = document.getElementById("emptyTitle");
  var emptyHelp = document.getElementById("emptyHelp");
  var emptyReset = document.getElementById("emptyReset");
  var collection = document.getElementById("collection");
  var docGrid = document.getElementById("docGrid");

  var subjectLabels = {};
  filterButtons.forEach(function (button) {
    if (button.dataset.filter && button.dataset.filter !== "all") {
      subjectLabels[button.dataset.filter] = button.dataset.label || "";
    }
  });

  var state = {
    subject: "all",
    query: ""
  };

  function preferredScrollBehavior() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth";
  }

  function syncUrl() {
    try {
      var url = new URL(window.location.href);
      if (state.subject === "all") {
        url.searchParams.delete("subject");
      } else {
        url.searchParams.set("subject", state.subject);
      }
      var query = searchInput ? searchInput.value.trim() : "";
      if (query) {
        url.searchParams.set("q", query);
      } else {
        url.searchParams.delete("q");
      }
      window.history.replaceState(null, "", url);
    } catch (error) {
      /* file:// pages may not allow history updates. */
    }
  }

  function render() {
    var tokens = state.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    var visible = 0;

    cards.forEach(function (card) {
      var subjectMatch =
        state.subject === "all" || card.dataset.subject === state.subject;
      var haystack = card.dataset.search || "";
      var queryMatch = tokens.every(function (token) {
        return haystack.indexOf(token) !== -1;
      });
      var show = subjectMatch && queryMatch;
      card.hidden = !show;
      if (show) visible += 1;
    });

    groupBlocks.forEach(function (block) {
      var anyVisible = false;
      block.querySelectorAll(".doc-card").forEach(function (card) {
        if (!card.hidden) anyVisible = true;
      });
      block.hidden = !anyVisible;
    });

    filterButtons.forEach(function (button) {
      var active = button.dataset.filter === state.subject;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });

    if (resultCount) {
      if (state.subject === "all" && tokens.length === 0) {
        resultCount.textContent = "共 " + cards.length + " 份资料";
      } else if (tokens.length > 0) {
        resultCount.textContent = "找到 " + visible + " 份资料";
      } else {
        resultCount.textContent =
          (subjectLabels[state.subject] || "当前科目") + " · " + visible + " 份资料";
      }
    }

    if (emptyState) {
      emptyState.hidden = visible !== 0;
    }
    if (emptyTitle && emptyHelp) {
      var subjectEmpty =
        tokens.length === 0 && state.subject !== "all" && visible === 0;
      if (subjectEmpty) {
        emptyTitle.textContent =
          (subjectLabels[state.subject] || "这个科目") + "的资料还没上传";
        emptyHelp.textContent = "真题上传后会显示在这里。";
      } else {
        emptyTitle.textContent = "没有找到匹配的资料";
        emptyHelp.textContent = "换个关键词，或清除当前的筛选条件试试。";
      }
    }
    if (searchClear) {
      searchClear.hidden = state.query.length === 0;
    }

    syncUrl();
  }

  function setSubject(subject, options) {
    options = options || {};
    state.subject = subject;
    if (options.clearSearch && searchInput) {
      searchInput.value = "";
      state.query = "";
    }
    render();
    if (options.scroll && collection) {
      collection.scrollIntoView({
        behavior: preferredScrollBehavior(),
        block: "start"
      });
    }
  }

  filterButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      setSubject(button.dataset.filter || "all");
    });
  });

  subjectLinks.forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      setSubject(link.dataset.filterLink || "all", {
        clearSearch: true,
        scroll: true
      });
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", function () {
      state.query = searchInput.value;
      render();
    });
  }

  if (searchClear && searchInput) {
    searchClear.addEventListener("click", function () {
      searchInput.value = "";
      state.query = "";
      render();
      searchInput.focus();
    });
  }

  if (emptyReset) {
    emptyReset.addEventListener("click", function () {
      if (searchInput) searchInput.value = "";
      state.query = "";
      setSubject("all");
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }

    var target = event.target;
    var typing =
      target instanceof HTMLElement &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable);

    if (event.key === "/" && !typing && searchInput) {
      event.preventDefault();
      searchInput.focus();
      searchInput.select();
    }

    if (event.key === "Escape" && searchInput && target === searchInput) {
      searchInput.value = "";
      state.query = "";
      render();
    }
  });

  var dialog = document.getElementById("previewDialog");
  var previewFrame = document.getElementById("previewFrame");
  var previewTitle = document.getElementById("previewTitle");
  var previewMeta = document.getElementById("previewMeta");
  var previewOpen = document.getElementById("previewOpen");
  var previewClose = document.getElementById("previewClose");

  function openPreview(button) {
    var pdf = button.dataset.pdf;
    if (!pdf) return;

    if (!dialog || typeof dialog.showModal !== "function") {
      window.open(pdf, "_blank", "noopener");
      return;
    }

    if (previewTitle) previewTitle.textContent = button.dataset.title || "资料预览";
    if (previewMeta) previewMeta.textContent = button.dataset.meta || "";
    if (previewOpen) previewOpen.href = pdf;
    if (previewFrame) {
      previewFrame.title = (button.dataset.title || "资料") + " · PDF 预览";
      previewFrame.src = pdf + "#view=FitH&toolbar=0&navpanes=0";
    }

    dialog.showModal();
    document.body.classList.add("modal-open");
  }

  if (docGrid) {
    docGrid.addEventListener("click", function (event) {
      if (!(event.target instanceof Element)) return;
      var button = event.target.closest(".js-preview");
      if (!button) return;
      event.preventDefault();
      openPreview(button);
    });
  }

  if (dialog) {
    if (previewClose) {
      previewClose.addEventListener("click", function () {
        dialog.close();
      });
    }
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) {
        dialog.close();
      }
    });
    dialog.addEventListener("close", function () {
      document.body.classList.remove("modal-open");
      if (previewFrame) previewFrame.src = "about:blank";
    });
  }

  // Read deep-link state from the URL on first load.
  try {
    var params = new URLSearchParams(window.location.search);
    var subjectParam = params.get("subject");
    var queryParam = params.get("q");
    if (
      subjectParam &&
      subjectParam !== "all" &&
      filterButtons.some(function (button) {
        return button.dataset.filter === subjectParam;
      })
    ) {
      state.subject = subjectParam;
    }
    if (queryParam && searchInput) {
      searchInput.value = queryParam;
      state.query = queryParam;
    }
  } catch (error) {
    /* ignore malformed URLs */
  }

  render();
})();
