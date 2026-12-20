import Phaser from "phaser";
export function simulate(parent: HTMLElement, turn: boolean, brake: boolean) {
  return new Phaser.Game({
    type: Phaser.CANVAS,
    width: 540,
    height: 135,
    parent,
    audio: { noAudio: true },
    scene: {
      create(this: Phaser.Scene) {
        const g = this.add.graphics();
        g.fillStyle(0x9abb88)
          .fillRect(0, 0, 540, 135)
          .fillStyle(0x424957)
          .fillRect(0, 14, 540, 108);
        for (let i = 0; i < 540; i += 48)
          g.fillStyle(0xfff3cf).fillRect(i, 66, 25, 3);
        g.fillStyle(0xe77336)
          .fillCircle(423, 94, 10)
          .fillStyle(0xfaf5e4)
          .fillRect(400, 10, 120, 5);
        const car = this.add.graphics();
        car
          .fillStyle(0xfffbeb)
          .fillRoundedRect(-35, -16, 70, 32, 8)
          .fillStyle(0x183835)
          .fillRoundedRect(-20, -14, 38, 28, 5)
          .fillStyle(0xffad39)
          .fillRect(29, -12, 6, 24);
        car.setPosition(50, 94);
        this.tweens.add({
          targets: car,
          x: brake ? 338 : 420,
          y: turn ? 30 : 94,
          duration: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? 1
            : 1300,
          ease: brake ? "Quad.easeOut" : "Linear",
        });
      },
    },
  });
}
