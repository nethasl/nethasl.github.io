/* NSL Psychology — cookie choice and Google Analytics (loaded only with consent)
   To switch analytics on, put the GA4 measurement ID (starts with "G-") in the
   data-ga-id attribute of the <script> tag that loads this file, on every page.
   While the attribute is empty, no banner is shown and nothing is sent to Google. */
(function () {
  'use strict';

  var me = document.currentScript;
  var GA_ID = me ? (me.getAttribute('data-ga-id') || '').trim() : '';
  var KEY = 'nsl-cookie-consent-v2'; // 'granted' or 'denied'. New name = everyone is asked again (ad measurement added Dec 2026)

  var banner = document.getElementById('cookie-banner');
  var settingsLinks = document.querySelectorAll('[data-cookie-settings]');

  // No analytics configured: hide the cookie settings link and stop here
  if (!/^G-[A-Z0-9]+$/.test(GA_ID)) {
    settingsLinks.forEach(function (el) { el.hidden = true; });
    return;
  }

  // Remove the earlier analytics-only choice
  try { window.localStorage.removeItem('nsl-analytics-consent'); } catch (e) { /* nothing stored */ }

  function getChoice() {
    try { return window.localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function saveChoice(value) {
    try { window.localStorage.setItem(KEY, value); } catch (e) { /* private browsing: choice lasts this visit */ }
  }

  var loaded = false;
  function loadAnalytics() {
    if (loaded) { // accepted again after withdrawing on the same page
      window['ga-disable-' + GA_ID] = false;
      window.gtag('consent', 'update', { analytics_storage: 'granted', ad_storage: 'granted', ad_user_data: 'granted' });
      return;
    }
    loaded = true;
    window['ga-disable-' + GA_ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    // Measurement only: no personalised advertising
    window.gtag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'denied'
    });
    window.gtag('config', GA_ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
    document.head.appendChild(s);
  }

  // Enquiry events: clicks on the email address, the telephone number and "Get in touch" buttons.
  // Sent only while analytics is switched on with consent. No email address or number is sent.
  document.addEventListener('click', function (e) {
    if (!loaded || window['ga-disable-' + GA_ID] || typeof window.gtag !== 'function') return;
    var a = e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '';
    var section = a.closest('section, footer, header');
    var params = {
      link_text: (a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60),
      page_section: section ? (section.id || section.tagName.toLowerCase()) : 'page'
    };
    // For email and telephone links, send only where on the page the click happened
    if (href.indexOf('mailto:') === 0) window.gtag('event', 'contact_email_click', { page_section: params.page_section });
    else if (href.indexOf('tel:') === 0) window.gtag('event', 'contact_phone_click', { page_section: params.page_section });
    else if (href === '#contact' || /index\.html#contact$/.test(href)) window.gtag('event', 'get_in_touch_click', params);
  });

  // Stop analytics and remove its cookies if consent is withdrawn
  function stopAnalytics() {
    window['ga-disable-' + GA_ID] = true;
    if (loaded) window.gtag('consent', 'update', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied' });
    var host = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (name === '_ga' || name.indexOf('_ga_') === 0 || name === '_gid' || name === '_gat' ||
          name.indexOf('_gcl_') === 0 || name.indexOf('_gac_') === 0) {
        ['', host, '.' + host, location.hostname].forEach(function (domain) {
          document.cookie = name + '=; Max-Age=0; path=/' + (domain ? '; domain=' + domain : '');
        });
      }
    });
  }

  function showBanner() {
    if (!banner) return;
    banner.hidden = false;
  }
  function hideBanner() {
    if (!banner) return;
    banner.hidden = true;
  }

  if (banner) {
    banner.querySelector('[data-consent="accept"]').addEventListener('click', function () {
      saveChoice('granted'); hideBanner(); loadAnalytics();
    });
    banner.querySelector('[data-consent="reject"]').addEventListener('click', function () {
      saveChoice('denied'); hideBanner(); stopAnalytics();
    });
  }
  settingsLinks.forEach(function (el) {
    el.hidden = false;
    el.addEventListener('click', function (e) {
      e.preventDefault();
      showBanner();
      var first = banner && banner.querySelector('button');
      if (first) first.focus();
    });
  });

  var choice = getChoice();
  if (choice === 'granted') loadAnalytics();
  else if (choice !== 'denied') showBanner();
})();
