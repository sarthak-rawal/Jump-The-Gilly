// Pack system — definitions and modifier logic

export const PACK_DEFINITIONS = {
  BOXER_COMBO: {
    id: 'BOXER_COMBO',
    name: 'Boxer Combo',
    description: 'Unleash a lightning-fast boxing combination. +25% hand strike damage this round.',
    icon: '🥊',
    color: '#e74c3c',
    effect: { handDamage: 1.25, strikeAccuracy: 1.1 }
  },
  TAKEDOWN_DEFENCE: {
    id: 'TAKEDOWN_DEFENCE',
    name: 'Takedown Defence',
    description: 'Fortify your base. +35% takedown defense this round.',
    icon: '🛡️',
    color: '#3498db',
    effect: { takedownDefense: 1.35 }
  },
  SUBMISSION_EXPERT: {
    id: 'SUBMISSION_EXPERT',
    name: 'Submission Expert',
    description: 'Seek the finish. +30% submission success rate this round.',
    icon: '🔒',
    color: '#9b59b6',
    effect: { submissionBonus: 1.3 }
  },
  SUBMISSION_ESCAPE: {
    id: 'SUBMISSION_ESCAPE',
    name: 'Submission Escape Expert',
    description: 'Slip out of danger. +40% submission escape rate this round.',
    icon: '🔓',
    color: '#1abc9c',
    effect: { submissionEscape: 1.4 }
  },
  STRIKER_COMBO: {
    id: 'STRIKER_COMBO',
    name: 'Striker Combo',
    description: '1-2 punch into a leg kick. High-damage sequence this round.',
    icon: '⚡',
    color: '#f39c12',
    effect: { handDamage: 1.2, legDamage: 1.3, strikeAccuracy: 1.15, comboAttack: true }
  },
  TAKEDOWN_EXPERT: {
    id: 'TAKEDOWN_EXPERT',
    name: 'Takedown Expert',
    description: 'Shoot for glory. +35% takedown success this round.',
    icon: '🤼',
    color: '#e67e22',
    effect: { takedownBonus: 1.35 }
  },
  CLINCH_MACHINE: {
    id: 'CLINCH_MACHINE',
    name: 'Clinch Machine',
    description: 'Dominate the dirty boxing. Clinch strikes wobble the opponent.',
    icon: '💪',
    color: '#c0392b',
    effect: { clinchDamage: 1.5, clinchFrequency: 1.3 }
  },
  CLINCH_RELEASE: {
    id: 'CLINCH_RELEASE',
    name: 'Clinch Release',
    description: 'Escape the clinch clean, no damage taken.',
    icon: '🌀',
    color: '#27ae60',
    effect: { clinchRelease: true, clinchEscapeDamageReduction: 1.0 }
  },
  FLOW_STATE: {
    id: 'FLOW_STATE',
    name: 'Flow State',
    description: 'Enter the zone. +30% dodge rate this round.',
    icon: '🌊',
    color: '#2980b9',
    effect: { dodgeBonus: 0.3 }
  },
  FLOW_STATE_PLUS: {
    id: 'FLOW_STATE_PLUS',
    name: 'Flow State++',
    description: 'Flow and counter. +20% dodge and +25% counter-strike damage.',
    icon: '✨',
    color: '#8e44ad',
    effect: { dodgeBonus: 0.2, counterDamage: 1.25, strikeAccuracy: 1.1 }
  }
};

export const PACK_IDS = Object.keys(PACK_DEFINITIONS);

// Generate 3 random packs for a drop (no duplicates in the same drop)
export function generatePackDrop(excludeIds = []) {
  const available = PACK_IDS.filter(id => !excludeIds.includes(id));
  const shuffled = [...available].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 3).map(id => PACK_DEFINITIONS[id]);
}

// Merge pack effects from all selected packs in a round into one modifier object
export function applyPackModifiers(selectedPackIds) {
  const modifiers = {
    handDamage: 1.0,
    legDamage: 1.0,
    strikeDamage: 1.0,
    strikeAccuracy: 1.0,
    takedownBonus: 1.0,
    takedownDefense: 1.0,
    submissionBonus: 1.0,
    submissionEscape: 1.0,
    clinchDamage: 1.0,
    clinchRelease: false,
    clinchFrequency: 1.0,
    dodgeBonus: 0.0,
    counterDamage: 1.0,
    comboAttack: false
  };

  selectedPackIds.forEach(packId => {
    const pack = PACK_DEFINITIONS[packId];
    if (!pack) return;
    const eff = pack.effect;

    if (eff.handDamage)       modifiers.handDamage       *= eff.handDamage;
    if (eff.legDamage)        modifiers.legDamage        *= eff.legDamage;
    if (eff.strikeDamage)     modifiers.strikeDamage     *= eff.strikeDamage;
    if (eff.strikeAccuracy)   modifiers.strikeAccuracy   *= eff.strikeAccuracy;
    if (eff.takedownBonus)    modifiers.takedownBonus    *= eff.takedownBonus;
    if (eff.takedownDefense)  modifiers.takedownDefense  *= eff.takedownDefense;
    if (eff.submissionBonus)  modifiers.submissionBonus  *= eff.submissionBonus;
    if (eff.submissionEscape) modifiers.submissionEscape *= eff.submissionEscape;
    if (eff.clinchDamage)     modifiers.clinchDamage     *= eff.clinchDamage;
    if (eff.clinchRelease)    modifiers.clinchRelease     = true;
    if (eff.clinchFrequency)  modifiers.clinchFrequency  *= eff.clinchFrequency;
    if (eff.dodgeBonus)       modifiers.dodgeBonus       += eff.dodgeBonus;
    if (eff.counterDamage)    modifiers.counterDamage    *= eff.counterDamage;
    if (eff.comboAttack)      modifiers.comboAttack       = true;
  });

  // Global strike damage merges hand/leg specializations
  modifiers.strikeDamage *= (modifiers.handDamage + modifiers.legDamage) / 2;

  return modifiers;
}
