import Phaser from 'phaser';

/** Kâğıt renginde kısa bir kararma ile sahne geçişi. */
export function goTo(scene: Phaser.Scene, key: string, data?: object): void {
  const cam = scene.cameras.main;
  if (cam.fadeEffect.isRunning) return;
  scene.input.enabled = false;
  cam.fadeOut(180, 244, 233, 216);
  cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => scene.scene.start(key, data));
}

export function fadeIn(scene: Phaser.Scene): void {
  scene.cameras.main.fadeIn(220, 244, 233, 216);
}
