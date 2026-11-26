export const assessmentScale = 10;

const scoreFormat = new Intl.NumberFormat("en", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 3
});
const percentFormat = new Intl.NumberFormat("en", {
  style: "percent",
  maximumFractionDigits: 2
});

export function evaluateAssessment(scores) {
  const score = scores.reduce((sum, value) => sum + value, 0) / scores.length;
  const ratio = score / assessmentScale;
  return {
    score: scoreFormat.format(score),
    performance: percentFormat.format(ratio),
    percent: ratio * 100
  };
}

const form = typeof document !== "undefined" && document.querySelector("[data-jun-assessment]");
if (form) {
  const controls = [...form.querySelectorAll("input[type=range]")].map((input) => ({
    input,
    labelValue: form.querySelector(`[data-value-for="${input.id}"]`)
  }));
  const finalScore = form.querySelector("[data-final-score]");
  const performance = form.querySelector("[data-overall-performance]");
  const meter = form.querySelector("meter");

  function update() {
    const scores = controls.map(({ input, labelValue }) => {
      const value = input.valueAsNumber;
      labelValue.textContent = value.toFixed(1);
      input.style.setProperty("--score-fill", `${100 * value / assessmentScale}%`);
      return value;
    });
    const result = evaluateAssessment(scores);
    finalScore.textContent = result.score;
    performance.textContent = result.performance;
    meter.value = result.percent;
  }

  form.addEventListener("input", update);
  form.addEventListener("reset", () => requestAnimationFrame(update));
  window.addEventListener("pageshow", update);
  update();
}
