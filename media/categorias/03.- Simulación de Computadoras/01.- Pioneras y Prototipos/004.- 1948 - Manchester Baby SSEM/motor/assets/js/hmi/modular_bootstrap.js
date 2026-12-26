// RESPONSABILIDAD DEL ARCHIVO: Instala módulos una sola vez y define el orden de arranque.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM · ARRANQUE MODULAR DEL HMI.
// Carga una sola vez cada propietario visual y conecta el compositor al final.
(function (global) {
  'use strict';

  // === REGISTRO =============================================================
  const modules = global.BabySSEMModules;
  if (!modules) throw new Error('BabySSEMModules registry not loaded');

  // === BASE Y ESTADO GENERAL ================================================
  modules.scene_controller.install();
  modules.power_supply.installPowerSystem();
  modules.main_scene.installMainSceneBase();
  modules.interaction_guard.installInteractionGuard();

  // === BLOQUES FÍSICOS DEL PANEL ============================================
  modules.program_loader.installTapeReel();
  modules.main_scene.installPanelAlignment();
  modules.io_switch_panel.installIOSwitchLayout();
  modules.main_scene.installBlockAlignment();
  modules.main_scene.installFineAlignment();
  modules.main_scene.installPrecisionAlignment();
  modules.program_loader.installReelAnimation();
  if (modules.program_loader.installFunctionalIndicators) modules.program_loader.installFunctionalIndicators();
  if (modules.crt_controls && modules.crt_controls.install) modules.crt_controls.install();
  if (modules.relay_banks && modules.relay_banks.install) modules.relay_banks.install();
  if (modules.sound_unit && modules.sound_unit.install) modules.sound_unit.install();
  // Power and all CRT knobs are owned by the unified crt_controls overlay.

  // === PANTALLAS Y COMPOSICIÓN FINAL ========================================
  modules.memory_canvas_overlay.install();
  modules.oscilloscope.install();
  if (modules.monitor2_crt && modules.monitor2_crt.install) modules.monitor2_crt.install();
  if (modules.crt_display && modules.crt_display.install) modules.crt_display.install();
  modules.main_compositor.install();
})(window);
