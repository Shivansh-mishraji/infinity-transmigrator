// Vacant vessels are prepared by local institutions. Entering one never displaces an NPC.
export const origins: Readonly<Record<string, { birthplace: string; vessel: string; threshold: number }>> = {
  shinobi: { birthplace: 'Reedwatch', vessel: 'Covenant sentinel', threshold: 40 },
  modern: { birthplace: 'Cinder Quay', vessel: 'Continuity volunteer', threshold: 30 },
  arcane: { birthplace: 'Vesper Archive', vessel: 'Archive warden', threshold: 30 },
  immortal: { birthplace: 'Cloudstep', vessel: 'Jade sanctuary keeper', threshold: 45 },
  awakening: { birthplace: 'Riftwatch', vessel: 'Gate rescue specialist', threshold: 50 },
  galactic: { birthplace: 'Lys Drift', vessel: 'Lifeboat navigator', threshold: 60 },
  divine: { birthplace: 'The Equinox Court', vessel: 'Equinox emissary', threshold: 75 },
};
