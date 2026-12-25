const BASE_LOOKS = [
  ["normal", "Texture"],
  ["plain", "Plain"],
  ["checker", "UV check"],
];

// Surface view buttons, plus a menu of whichever texture maps the model actually has.
export default function LookControls({ look, onLook, info }) {
  const channels = info ? info.slots : [];
  const channelValue = look.startsWith("map:") ? look : "";

  return (
    <>
      <div className="segmented" role="group" aria-label="Surface view">
        {BASE_LOOKS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            className="secondary"
            aria-pressed={look === value}
            onClick={() => onLook(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {channels.length > 0 && (
        <select
          className="select-dark"
          aria-label="Texture channel"
          value={channelValue}
          onChange={(e) => onLook(e.target.value || "normal")}
        >
          <option value="">Channels…</option>
          {channels.map((c) => (
            <option key={c.slot} value={`map:${c.slot}`}>
              {c.label} map
            </option>
          ))}
        </select>
      )}
    </>
  );
}
