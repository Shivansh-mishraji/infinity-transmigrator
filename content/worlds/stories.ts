type Arc = {
  days: readonly [number, number, number];
  trust: number;
  warning: string;
  accord: string;
  rupture: string;
  resolution: string;
  fallout: string;
};

export const arcs: Readonly<Record<string, Arc>> = {
  shinobi: {
    days: [60, 120, 240], trust: 30,
    warning: 'Asha Ren finds two boundary stones moved upstream of Reedwatch.',
    accord: 'The reed clans agree to share patrol records under Asha’s seal.',
    rupture: 'Toru refuses to open the clan ledgers. The two patrols mobilize separately.',
    resolution: 'The shared ledgers expose a forged raid order. The clans reopen the crossings.',
    fallout: 'A patrol mistakes a relief convoy for a raid. Reedwatch closes the crossings.',
  },
  modern: {
    days: [30, 150, 210], trust: 30,
    warning: 'Mira Sen finds that Cinder Quay’s cooling loop cannot meet summer demand.',
    accord: 'The cooperative publishes its load data and the wards accept a rolling shutdown.',
    rupture: 'Dev blocks access to the plant logs. Each ward stockpiles its own backup supply.',
    resolution: 'The rolling shutdown holds long enough to repair the quay’s cooling pumps.',
    fallout: 'The pumps shut down together. Food stores spoil during the quay’s blackout.',
  },
  arcane: {
    days: [90, 180, 270], trust: 30,
    warning: 'Kael hears the drowned bells ring beneath the Vesper Archive.',
    accord: 'Kael gains permission to convene the keepers and combine their seal fragments.',
    rupture: 'The keepers refuse to share their fragments. Ilyra takes charge of the west vault.',
    resolution: 'The assembled seal stills the bells. The archive reopens its flooded galleries.',
    fallout: 'The drowned bells wake the old galleries. The keepers abandon the lower archive.',
  },
  immortal: {
    days: [120, 210, 360], trust: 60,
    warning: 'Cloudstep’s elders discover that their ascension terrace draws from the mortal wells.',
    accord: 'Lin persuades the sect to yield the terrace and redistribute its flow.',
    rupture: 'Shen rallies the inner court behind the ascension trial. The outer disciples withdraw.',
    resolution: 'The sect diverts the trial’s overflow into the valley and retains its wells.',
    fallout: 'The trial empties the valley wells. The mortal households leave Cloudstep.',
  },
  awakening: {
    days: [30, 90, 150], trust: 30,
    warning: 'Riftwatch instruments detect a second pulse under the old evacuation gate.',
    accord: 'Nia convinces the guild to share its route with the civilian rescue crews.',
    rupture: 'Riven reserves the tunnel for guild teams. Civilian crews withdraw before the breach.',
    resolution: 'The joint crews clear Riftwatch before the tunnel gives way.',
    fallout: 'The gate ruptures before the evacuation finishes. The guild seals the lower district.',
  },
  galactic: {
    days: [90, 240, 450], trust: 60,
    warning: 'Lys Drift’s navigation clocks diverge from the star’s published ephemeris.',
    accord: 'Ena wins a joint launch window and assigns unused berth space to the outer stations.',
    rupture: 'Orin allocates the remaining berths privately. The stations launch on competing schedules.',
    resolution: 'The joint convoy makes its burn before the flare destroys the beacon chain.',
    fallout: 'Uncoordinated departures overload the beacon chain. Several stations miss the window.',
  },
  divine: {
    days: [150, 330, 540], trust: 60,
    warning: 'Two Equinox judges record incompatible verdicts for the same soul.',
    accord: 'Aurel and the assembly place the disputed verdicts under joint review.',
    rupture: 'Nyra convenes a second court. The two registries issue contradictory writs.',
    resolution: 'The courts recognize a common register. The disputed souls leave the threshold.',
    fallout: 'The rival writs bind the same souls to separate courts. The threshold closes.',
  },
};
