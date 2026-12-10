export const CONFIG_VERSION = 1;
export const DEFAULTS = Object.freeze({
  version: CONFIG_VERSION,
  logger: Object.freeze({ level: 'INFO', colors: true, icons: true, timestamps: true, output: 'log' }),
  supervisor: Object.freeze({ intervalMs: 15000, rootIntervalMs: 300000 }),
  resources: Object.freeze({ homeReserveGb: 128, cashReserveFraction: 0.1, cashReserveCap: 100e9, sharedSpendPort: 0, sharedSpendFraction: 0.05, sharedSpendWindowMs: 60000, coordinatedRoi: false, coordinatedRam: false, hacknetRoiHours: 24 }),
  batch: Object.freeze({ processBudget: 6400, adaptiveQuotas: false, globalQuotas: false, liveRebalance: false }),
  stock: Object.freeze({ live: false, capitalFraction: 0.85 }),
  booster: Object.freeze({ minGainPercent: 5, trialMs: 120000 }),
  automation: Object.freeze({ advancedManagement: false, advancedStrategy: false, autoInstallAugmentations: false, autoChangeBitNode: false, autoPurchaseAugmentations: false, autoNeuroFlux: false, autoSwitchFactionWork: false, preferredAugmentations: '', augmentationBudgetFraction: 0.05, augmentationMaxPurchases: 5, augmentationResetMinimum: 10, cityFactionGroup: 'none' })
});
