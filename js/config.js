(function (global) {
  'use strict';

  const Ieum = (global.Ieum = global.Ieum || {});

  const DEFAULT_CONFIG = {
    APP_NAME: '우리가족 이음',
    APPS_SCRIPT_URL: '',
    KAKAO_JS_KEY: '',
    GOOGLE_CLIENT_ID: '',
    DEFAULT_PIN: '1234',
    STORAGE_KEY: 'family_ieum_db_v1',
    SESSION_KEY: 'family_ieum_session_v1',
    RUNTIME_CFG_KEY: 'family_ieum_runtime_cfg_v1'
  };

  function getRuntimeConfig() {
    try {
      const raw = global.localStorage.getItem(DEFAULT_CONFIG.RUNTIME_CFG_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return Object.assign({}, DEFAULT_CONFIG, parsed);
    } catch (e) {
      return Object.assign({}, DEFAULT_CONFIG);
    }
  }

  function saveRuntimeConfig(patch) {
    const current = getRuntimeConfig();
    const next = Object.assign({}, current, patch);
    try {
      global.localStorage.setItem(DEFAULT_CONFIG.RUNTIME_CFG_KEY, JSON.stringify(next));
    } catch (e) {
      // ignore storage quota errors
    }
    return next;
  }

  Ieum.Config = {
    defaults: DEFAULT_CONFIG,
    get: getRuntimeConfig,
    save: saveRuntimeConfig
  };
})(window);
