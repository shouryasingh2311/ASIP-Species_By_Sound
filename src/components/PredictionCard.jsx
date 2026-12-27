export default function PredictionCard({ clip, hide }) {
  const n = clip.predicted_confidence;
  return (
    <section>
      <small>SIMULATED PREDICTION</small>
      <h2>
        {hide ? "Prediction hidden" : clip.predicted_label}{" "}
        {!hide && (
          <code className="float-right">
            {n == null ? "—" : Math.round(n * 100) + "%"}
          </code>
        )}
      </h2>
      {!hide && <progress value={n ?? 0} max="1" />}
      <p>Simulated baseline (BirdNET-Analyzer) — not CWS classifier</p>
    </section>
  );
}
