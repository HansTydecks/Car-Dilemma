// Small legacy two-person worksheet preview.
export function simulate(parent: HTMLElement, turn: boolean, brake: boolean) {
  parent.innerHTML =
    '<svg viewBox="0 0 540 135" width="100%"><rect width="540" height="135" fill="#9abb88"/><path d="M0 68H540" stroke="#424957" stroke-width="108"/><path d="M0 68H540" stroke="#fff3cf" stroke-dasharray="25 23" stroke-width="3"/><circle cx="423" cy="94" r="10" fill="#e77336"/><g><rect x="-35" y="-16" width="70" height="32" rx="8" fill="#fffbeb"/><rect x="-20" y="-14" width="38" height="28" rx="5" fill="#183835"/><rect x="29" y="-12" width="6" height="24" fill="#ffad39"/></g></svg>';
  const animation = parent
    .querySelector("g")!
    .animate(
      [
        { transform: "translate(50px,94px)" },
        {
          transform:
            "translate(" +
            (brake ? 338 : 420) +
            "px," +
            (turn ? 30 : 94) +
            "px)",
        },
      ],
      {
        duration: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? 1
          : 1300,
        easing: brake ? "ease-out" : "linear",
        fill: "forwards",
      },
    );
  return {
    destroy() {
      animation.cancel();
      parent.replaceChildren();
    },
  };
}
