import Phaser from 'phaser';
import { LevelScene } from './scenes/LevelScene';
import { UIManager } from './ui/UIManager';

let game: Phaser.Game | null = null;

function startPhaserGame(chapter: number): void {
  if (game) {
    game.scene.start('LevelScene', { chapter });
    return;
  }

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: 1120,
    height: 640,
    backgroundColor: '#120e16',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 1180 },
        debug: false,
      },
    },
    scene: [],
  };

  game = new Phaser.Game(config);
  game.scene.add('LevelScene', LevelScene, true, { chapter });
}

new UIManager((chapter) => {
  startPhaserGame(chapter);
});
