import React from 'react';
import { PACK_DEFINITIONS } from '../game/packSystem';

function PackCard({ pack, selected, onSelect, disabled }) {
  return (
    <button
      className={`pack-card ${selected ? 'pack-selected' : ''} ${disabled ? 'pack-disabled' : ''}`}
      style={{ '--pack-color': pack.color }}
      onClick={() => !disabled && onSelect(pack.id)}
      disabled={disabled}
    >
      <div className="pack-icon">{pack.icon}</div>
      <div className="pack-name">{pack.name}</div>
      <div className="pack-desc">{pack.description}</div>
      {selected && <div className="pack-check">✓ SELECTED</div>}
    </button>
  );
}

export default function PackSelector({ dropNumber, packs, selectedPack, onSelect, onConfirm }) {
  return (
    <div className="pack-selector-overlay">
      <div className="pack-selector-box">
        <div className="pack-selector-header">
          <div className="pack-drop-label">PACK DROP {dropNumber} of 2</div>
          <div className="pack-selector-sub">Choose one pack to use this round</div>
        </div>

        <div className="pack-cards-grid">
          {packs.map(pack => (
            <PackCard
              key={pack.id}
              pack={pack}
              selected={selectedPack === pack.id}
              onSelect={onSelect}
              disabled={false}
            />
          ))}
        </div>

        <button
          className="btn-primary btn-large pack-confirm-btn"
          onClick={onConfirm}
          disabled={!selectedPack}
        >
          {selectedPack ? `USE ${PACK_DEFINITIONS[selectedPack]?.name.toUpperCase()}` : 'SELECT A PACK'}
        </button>
      </div>
    </div>
  );
}
