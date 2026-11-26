(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    if (!window.matchMedia('(max-width: 860px)').matches) {
      return;
    }

    var feed = document.getElementById('main');
    if (!feed) {
      return;
    }

    var mobile = Array.prototype.slice.call(feed.querySelectorAll('.mobile-service'));
    var scenes = Array.prototype.slice.call(feed.querySelectorAll('.scene')).filter(function (scene) { return !scene.classList.contains('scene--pc-services'); });
    if (!mobile.length || !scenes.length) {
      return;
    }

    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var lastIndex = null;
    var programmatic = false;
    var scrollDirection = 1;
    var previousTop = feed.scrollTop;
    var debounceTimer = null;
    var releaseTimer = null;

    function nearestScene() {
      var top = feed.scrollTop;
      var nearest = null;
      var distance = Infinity;
      for (var i = 0; i < scenes.length; i++) {
        var current = Math.abs(scenes[i].offsetTop - top);
        if (current < distance) {
          distance = current;
          nearest = scenes[i];
        }
      }
      return nearest;
    }

    function releaseProgrammatic() {
      programmatic = false;
      previousTop = feed.scrollTop;
      if (releaseTimer !== null) {
        clearTimeout(releaseTimer);
        releaseTimer = null;
      }
    }

    function jumpTo(index) {
      var target = mobile[index];
      if (!target) {
        return;
      }
      lastIndex = index;
      programmatic = true;
      if (debounceTimer !== null) {
        clearTimeout(debounceTimer);
        debounceTimer = null;
      }
      if (releaseTimer !== null) {
        clearTimeout(releaseTimer);
      }
      releaseTimer = setTimeout(releaseProgrammatic, reducedMotion.matches ? 160 : 900);
      feed.scrollTo({
        top: target.offsetTop,
        behavior: reducedMotion.matches ? 'auto' : 'smooth'
      });
    }

    function evaluate() {
      if (programmatic) {
        return;
      }
      var nearest = nearestScene();
      if (!nearest) {
        return;
      }
      var index = mobile.indexOf(nearest);
      if (index !== -1) {
        if (lastIndex !== null && Math.abs(index - lastIndex) > 1) {
          jumpTo(lastIndex + (index > lastIndex ? 1 : -1));
          return;
        }
        lastIndex = index;
        return;
      }
      if (lastIndex === null) {
        return;
      }
      var target = lastIndex + scrollDirection;
      if (target >= 0 && target < mobile.length) {
        jumpTo(target);
      }
    }

    function onScroll() {
      if (programmatic) {
        return;
      }
      var top = feed.scrollTop;
      if (top !== previousTop) {
        scrollDirection = top > previousTop ? 1 : -1;
        previousTop = top;
      }
      if (debounceTimer !== null) {
        clearTimeout(debounceTimer);
      }
      debounceTimer = setTimeout(function () {
        debounceTimer = null;
        evaluate();
      }, 140);
    }

    function onScrollEnd() {
      if (programmatic) {
        releaseProgrammatic();
        return;
      }
      if (debounceTimer !== null) {
        clearTimeout(debounceTimer);
        debounceTimer = null;
      }
      evaluate();
    }

    feed.addEventListener('scroll', onScroll, { passive: true });
    feed.addEventListener('scrollend', onScrollEnd);

    document.addEventListener('keydown', function (event) {
      if (event.key !== 'PageDown' && event.key !== 'PageUp') {
        return;
      }
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
        return;
      }
      var target = event.target;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) {
        return;
      }
      var current = mobile.indexOf(nearestScene());
      if (current === -1) {
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.key === 'PageDown') {
        if (current < mobile.length - 1) {
          jumpTo(current + 1);
        }
      } else if (event.key === 'PageUp') {
        if (current > 0) {
          jumpTo(current - 1);
        }
      }
    }, true);
  });
})();
