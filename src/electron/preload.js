// Preload Script - Electron
// Este script é executado antes do contexto de renderização
// Permite bridge controlado entre main process e renderer process

const { contextBridge, ipcRenderer } = require('electron');

// Expor APIs seguras para o renderer process
contextBridge.exposeInMainWorld('electron, {

  // Verificar status da instalação
  checkInstallationStatus: () => {
    return window.electronAPI.checkInstallationStatus();
  },

  // Obter configuração de estilo do tenant
  getTenantStyle: () => {
    return window.electronAPI.getTenantStyle();
  },

  // Log de evento para diário de bordo
  logDespatch: (despatchData) => {
    window.electronAPI.receiveDespatch(despatchData);
  },

  // Verificar se aplicação está em modo instalação
  isSetupMode: () => {
    return window.electronAPI.isSetupMode();
  },

  // Aplicar estilo personalizado
  applyTenantStyle: (styleConfig) => {
    window.electronAPI.applyTenantStyle(styleConfig);
  }
});

// Log de carregamento para dev-log
console.log('Preload Script carregado - electron bridge ativo');