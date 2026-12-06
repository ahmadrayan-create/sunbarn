import type { FarmLanguage } from '../types/farm';

export interface Translations {
  brand: string;
  tagline: string;
  nav: {
    story: string;
    signIn: string;
    startFree: string;
    enterDemo: string;
    backHome: string;
    signOut: string;
    openMunshiDemo: string;
  };
  landing: {
    kicker: string;
    headline: string;
    subhead: string;
    scrollPrompt: string;
    chapters: {
      c05: {
        time: string;
        period: string;
        title: string;
        body: string;
        registerHeader: string;
        registerLine1: string;
        registerLine2: string;
        missedCalls: string;
      };
      c10: {
        time: string;
        period: string;
        title: string;
        body: string;
        rowLabel: string;
        rowDelta: string;
        rowNote: string;
      };
      c13: {
        time: string;
        period: string;
        title: string;
        body: string;
        outageLabel: string;
        solarLabel: string;
        chillerNote: string;
      };
      c17: {
        time: string;
        period: string;
        title: string;
        body: string;
        animalName: string;
        treatmentNote: string;
        holdStamp: string;
      };
      c21: {
        time: string;
        period: string;
        title: string;
        body: string;
        briefTitle: string;
        briefLine1: string;
        briefLine2: string;
        briefMeta: string;
      };
    };
    closing: {
      eyebrow: string;
      oneLiner: string;
      enterDemo: string;
      startFree: string;
      enteringDemo: string;
    };
  };
  backendNotice: {
    title: string;
    body: string;
    hint: string;
    backToStory: string;
  };
  auth: {
    loginTitle: string;
    loginSubtitle: string;
    signupTitle: string;
    signupSubtitle: string;
    email: string;
    password: string;
    farmName: string;
    district: string;
    milkPrice: string;
    solarKw: string;
    tariff: string;
    signInBtn: string;
    signingIn: string;
    createFarmBtn: string;
    creatingFarm: string;
    enterDemoBtn: string;
    continueDemoBtn: string;
    demoNote: string;
    noAccount: string;
    haveAccount: string;
    goSignup: string;
    goLogin: string;
    districtPresets: string;
    errors: {
      invalidCredentials: string;
      requiredFields: string;
      confirmEmail: string;
      offlineLoginHint: string;
      generic: string;
    };
  };
  dataStatus: {
    live: string;
    demo: string;
    offlineCached: string;
    offlineWaitingPrefix: string;
    offlineWaitingSuffix: string;
    synced: string;
    explainLive: string;
    explainDemo: string;
    explainOfflineCached: string;
    explainOfflineOutbox: string;
    explainSynced: string;
  };
  pricing: {
    landingKicker: string;
    landingHeading: string;
    landingSubtitle: string;
    billingHeading: string;
    billingSubtitle: string;
    testModeNote: string;
    herdUsageLabel: string;
    currentPlan: string;
    switchPlan: string;
    switching: string;
    switchedPrefix: string;
    managePlan: string;
    tiers: {
      free: {
        name: string;
        price: string;
        features: string;
        landingCta: string;
      };
      farm: {
        name: string;
        price: string;
        features: string;
        landingCta: string;
      };
      enterprise: {
        name: string;
        price: string;
        features: string;
        landingCta: string;
      };
    };
  };
  app: {
    tabs: {
      today: string;
      alerts: string;
      herd: string;
      sun: string;
      settings: string;
    };
    metrics: {
      litresToday: string;
      sellableRevenue: string;
      openAlerts: string;
    };
    leak: {
      bannerPrefix: string;
      bannerSuffix: string;
      electricityJoin: string;
      electricitySuffix: string;
      electricityOnlyPrefix: string;
      electricityOnlySuffix: string;
      noneFound: string;
      viewBreakdown: string;
      hideBreakdown: string;
      perDay: string;
      perWeek: string;
      perMonth: string;
      solarLineTitle: string;
      openSunTab: string;
      avgLitres: string;
      feedCost: string;
      noLosingAnimals: string;
    };
    alerts: {
      heading: string;
      empty: string;
      markResolved: string;
      resolving: string;
      tellMunshi: string;
      farmWide: string;
      kinds: {
        health: string;
        milk_drop: string;
        treatment: string;
        heat: string;
        cost: string;
      };
    };
    herd: {
      heading: string;
      sortLoss: string;
      sortName: string;
      cols: {
        tag: string;
        animal: string;
        breed: string;
        today: string;
        sevenDay: string;
        profitDay: string;
        status: string;
      };
      kinds: {
        cow: string;
        buffalo: string;
      };
      statuses: {
        milking: string;
        dry: string;
        sick: string;
      };
      holdUntil: string;
      empty: string;
      viewAll: string;
      snapshotHeading: string;
      animalsUnit: string;
    };
    animalDetail: {
      backToHerd: string;
      profitBreakdown: string;
      avgLitres7: string;
      milkRevenueDay: string;
      feedCostDay: string;
      netProfitDay: string;
      holdZeroNote: string;
      costPerLitreLabel: string;
      editStatusHeading: string;
      statusLabel: string;
      holdDateLabel: string;
      clearHold: string;
      saveChanges: string;
      saving: string;
      saved: string;
      timelineHeading: string;
      noRecords: string;
      notFound: string;
    };
    settings: {
      heading: string;
      farmSection: string;
      farmName: string;
      district: string;
      milkPrice: string;
      munshiPin: string;
      saveFarm: string;
      savingFarm: string;
      savedFarm: string;
      qrHeading: string;
      qrBody: string;
      farmCodeLabel: string;
      joinUrlLabel: string;
      herdSection: string;
      addAnimalTitle: string;
      editAnimalTitle: string;
      tag: string;
      name: string;
      breed: string;
      kind: string;
      status: string;
      holdUntil: string;
      saveAnimal: string;
      addAnimalBtn: string;
      cancelEdit: string;
      editBtn: string;
      savedAnimal: string;
      energySection: string;
      solarKw: string;
      tariff: string;
      tariffHelper: string;
      outagesLabel: string;
      outageStart: string;
      outageEnd: string;
      addOutage: string;
      removeOutage: string;
      machinesSection: string;
      addMachineTitle: string;
      editMachineTitle: string;
      machineName: string;
      machineKind: string;
      machineKw: string;
      machineHours: string;
      machineStart: string;
      machineFlexible: string;
      fixedOption: string;
      flexibleOption: string;
      saveMachine: string;
      addMachineBtn: string;
      deleteMachineBtn: string;
      savedMachine: string;
      noMachines: string;
      emptyAnimals: string;
      freeAnimalLimitReached: string;
      dataSourceSection: string;
      dataSourceLive: string;
      dataSourceDemo: string;
      switchToDemo: string;
      switchToLive: string;
      switchingSource: string;
      resetDemoBtn: string;
      resetDemoDone: string;
      liveSwitchNeedsLogin: string;
      liveSwitchOffline: string;
    };
    sun: {
      heading: string;
      subheading: string;
      optimizeBtn: string;
      savePlanBtn: string;
      savingPlan: string;
      savedPlanNote: string;
      resetBtn: string;
      compareOriginal: string;
      showOptimized: string;
      savedPlanActive: string;
      baselineActive: string;
      loadSheddingLabel: string;
      toWord: string;
      canMove: string;
      milkAtRisk: string;
      atRisk: string;
      protectedTag: string;
      precoolName: string;
      noLoads: string;
      beforeLabel: string;
      afterLabel: string;
      peakLabel: string;
      lockedTitle: string;
      lockedBody: string;
      upgradeBtn: string;
      metrics: {
        gridUnitsDay: string;
        rsSavedDay: string;
        rsSavedMonth: string;
        litresProtected: string;
        costPerLitre: string;
        unitsSuffix: string;
      };
      kinds: {
        chiller: string;
        pump: string;
        cutter: string;
        milking: string;
        fans: string;
        other: string;
      };
    };
    brief: {
      timeMarker: string;
      title: string;
      loading: string;
      regenerate: string;
      regenerating: string;
      sendWhatsapp: string;
      fallbackNote: string;
      actionsHeading: string;
    };
    loading: string;
    noFarmTitle: string;
    noFarmBody: string;
    retry: string;
    quickLog: {
      heading: string;
      subheading: string;
    };
    arrival: {
      prefixMunshi: string;
      prefixOwner: string;
      dismiss: string;
    };
    qr: {
      button: string;
      title: string;
      captionPrefix: string;
      captionSuffix: string;
      waitingNote: string;
      close: string;
    };
  };
  munshi: {
    pinTitle: string;
    pinSubtitle: string;
    farmCodeLabel: string;
    enterPinBtn: string;
    checkingPin: string;
    wrongPinError: string;
    switchFarm: string;
    recentHeading: string;
    noRecent: string;
    tasksHeading: string;
    savedPrefix: string;
    savedSuffix: string;
  };
  composer: {
    placeholder: string;
    send: string;
    reading: string;
    micStart: string;
    micListening: string;
    micStop: string;
    micError: string;
    confirmHeading: string;
    highlightedLabel: string;
    unmatchedLabel: string;
    milkHoldWarningBefore: string;
    milkHoldWarningAfter: string;
    milkHoldDaysPrefix: string;
    milkHoldDaysSuffix: string;
    removeLine: string;
    confirmBtn: string;
    savingBtn: string;
    editMessageBtn: string;
    parseFailedNote: string;
    noRecordsNote: string;
    manualTitle: string;
    animalSelect: string;
    farmWideOption: string;
    typeLabel: string;
    litresLabel: string;
    sessionLabel: string;
    morning: string;
    evening: string;
    noteLabel: string;
    withdrawalLabel: string;
    amountLabel: string;
    saveManualBtn: string;
    backToMessageBtn: string;
    sourceGemini: string;
    sourceDevice: string;
    types: {
      milk: string;
      health: string;
      treatment: string;
      feed: string;
      expense: string;
      sale: string;
      payment: string;
      vaccination: string;
      breeding: string;
    };
  };
}

export const TRANSLATIONS: Record<FarmLanguage, Translations> = {
  en: {
    brand: 'SunBarn',
    tagline: 'The munshi talks. The owner sees money. The farm runs on the sun.',
    nav: {
      story: 'A Day on the Farm',
      signIn: 'Sign in',
      startFree: 'Start free',
      enterDemo: 'Enter demo farm',
      backHome: 'Back to story',
      signOut: 'Sign out',
      openMunshiDemo: 'Open munshi demo',
    },
    landing: {
      kicker: 'Okara · Sahiwal · Pattoki · Lahore',
      headline: 'One farm day, counted in litres and rupees.',
      subhead:
        'Bilal owns 40 animals near Okara and works in Lahore. His munshi keeps a paper register. Here is what happens between dawn and night.',
      scrollPrompt: 'Scroll through the day',
      chapters: {
        c05: {
          time: '05:00',
          period: 'Dawn · Okara Shed',
          title: 'The munshi starts milking. Bilal is asleep in Lahore.',
          body: 'Before traffic wakes on Canal Road, forty buffaloes and cows are already in the parlour. Every litre goes into a ruled notebook—and Bilal hears about it hours later by phone.',
          registerHeader: 'Register · Morning Session',
          registerLine1: 'Noori (Nili-Ravi) — 11.5 L',
          registerLine2: 'Chandni (Sahiwal) — 9.0 L',
          missedCalls: '6 missed calls',
        },
        c10: {
          time: '10:00',
          period: 'Mid-Morning · Feed Yard',
          title: 'Feed costs arrive. Which animal pays for it?',
          body: 'Wanda, green fodder, and minerals are weighed as one bulk bill. Without per-animal math, the lowest producers eat the profit of the strongest milkers.',
          rowLabel: 'Heera · Tag #04 · Sahiwal Cow',
          rowDelta: '−Rs 160 a day',
          rowNote: '3.2 L yield vs Rs 736 daily feed share',
        },
        c13: {
          time: '13:00',
          period: 'Noon · Solar & Grid',
          title: 'Load-shedding. 400 litres sit in a warm chiller.',
          body: 'At peak sun, 25 kW of panels sit above the shed while the grid trips off. Chiller temperature climbs while fodder cutters wait on the same afternoon slot.',
          outageLabel: 'Grid Outage · 13:00–15:00',
          solarLabel: '25 kW Solar Peak Overhead',
          chillerNote: '400 L milk tank · Chiller priority required',
        },
        c17: {
          time: '17:00',
          period: 'Dusk · Evening Milking',
          title: 'Evening milking. Rani had an injection yesterday.',
          body: 'Antibiotic withdrawal slips through paper pages. One mixed bucket spoils an entire evening batch for the buyer in Pattoki.',
          animalName: 'Rani · Tag #11',
          treatmentNote: 'Oxytetracycline · 48h withdrawal',
          holdStamp: 'Milk on hold until Wed',
        },
        c21: {
          time: '21:00',
          period: 'Night · Lahore Desk',
          title: 'Bilal reads one message instead of ten calls.',
          body: 'Before sleep, the day closes cleanly: sellable litres banked, sick holds isolated, and the exact rupees leaking in the shed.',
          briefTitle: 'Evening Farm Register Summary',
          briefLine1: 'Today: 382 L sellable (Rs 68,760). Rani held till Wed.',
          briefLine2: 'Weekly leak: Heera and Bholi losing Rs 290/day combined.',
          briefMeta: 'Okara Farm · Closed 21:00',
        },
      },
      closing: {
        eyebrow: 'Ready for your shed',
        oneLiner: 'The munshi talks. The owner sees money. The farm runs on the sun.',
        enterDemo: 'Enter demo farm',
        startFree: 'Start free',
        enteringDemo: 'Opening demo farm…',
      },
    },
    backendNotice: {
      title: 'Backend not connected yet',
      body: 'This preview does not have live Supabase project credentials configured yet.',
      hint: 'Add your project URL and anon key to connect authentication, farm records, and live alerts.',
      backToStory: 'Return to farm story',
    },
    auth: {
      loginTitle: 'Owner sign in',
      loginSubtitle: 'Open your farm register, live alerts, and herd profit ledger.',
      signupTitle: 'Register your farm',
      signupSubtitle: 'Set up your herd baseline in two minutes. Free to start.',
      email: 'Owner email',
      password: 'Password',
      farmName: 'Farm name',
      district: 'District',
      milkPrice: 'Milk price (PKR / litre)',
      solarKw: 'Solar capacity (kW)',
      tariff: 'Electricity tariff (PKR / unit)',
      signInBtn: 'Sign in to register',
      signingIn: 'Signing in…',
      createFarmBtn: 'Create farm & open ledger',
      creatingFarm: 'Setting up farm…',
      enterDemoBtn: 'Enter demo farm',
      continueDemoBtn: 'Continue now with demo data',
      demoNote: 'Opens Bilal’s 18-animal Okara demo farm (demo@sunbarn.pk).',
      noAccount: 'New to SunBarn?',
      haveAccount: 'Already have a farm account?',
      goSignup: 'Start free',
      goLogin: 'Sign in',
      districtPresets: 'Quick select:',
      errors: {
        invalidCredentials: 'That email or password did not match.',
        requiredFields: 'Please complete all farm details before continuing.',
        confirmEmail: 'Check your email to confirm your account, then sign in to finish creating your farm.',
        offlineLoginHint: 'Cannot reach live login right now. You can enter the demo farm offline below.',
        generic: 'Something went wrong while connecting. Please try again.',
      },
    },
    dataStatus: {
      live: 'Live · Supabase',
      demo: 'Demo data · works offline',
      offlineCached: 'Offline · showing saved data',
      offlineWaitingPrefix: 'Offline ·',
      offlineWaitingSuffix: 'waiting to sync',
      synced: 'Synced ✓',
      explainLive: 'Connected to your live Supabase farm register with real-time updates.',
      explainDemo: 'Running on Bilal Dairy Farm sample data saved on this device.',
      explainOfflineCached: 'No internet connection right now; showing your last saved farm register.',
      explainOfflineOutbox: 'Entries are saved on this device and will sync automatically when online.',
      explainSynced: 'Queued entries just finished syncing to the live farm register.',
    },
    pricing: {
      landingKicker: 'Transparent Register Pricing',
      landingHeading: 'Simple plans in rupees, built for real sheds.',
      landingSubtitle: 'Start free with your first 10 animals. Upgrade when your herd and solar plant grow.',
      billingHeading: 'Farm plan & billing',
      billingSubtitle: 'Choose the tier that matches your shed size and solar automation.',
      testModeNote: 'Test mode, no payment taken',
      herdUsageLabel: 'Registered herd',
      currentPlan: 'Current plan',
      switchPlan: 'Switch plan',
      switching: 'Switching…',
      switchedPrefix: 'Switched to plan:',
      managePlan: 'Manage plan',
      tiers: {
        free: {
          name: 'Free',
          price: 'Rs 0 / month',
          features: 'up to 10 animals · munshi app · alerts',
          landingCta: 'Start free',
        },
        farm: {
          name: 'Farm',
          price: 'Rs 4,999/month',
          features: 'up to 100 animals · profit per animal · Solar Farm Day · Milk Safety Guard · nightly brief',
          landingCta: 'Start Farm plan',
        },
        enterprise: {
          name: 'Enterprise',
          price: 'Rs 12,999/month',
          features: 'multiple farms · collection-centre reports',
          landingCta: 'Choose Enterprise',
        },
      },
    },
    app: {
      tabs: {
        today: 'Today',
        alerts: 'Alerts',
        herd: 'Herd',
        sun: 'Sun',
        settings: 'Settings',
      },
      metrics: {
        litresToday: 'Litres today',
        sellableRevenue: 'Sellable revenue today',
        openAlerts: 'Open alerts',
      },
      leak: {
        bannerPrefix: 'This week SunBarn found',
        bannerSuffix: 'leaking',
        electricityJoin: '… and',
        electricitySuffix: 'of electricity the sun could pay for',
        electricityOnlyPrefix: 'This week SunBarn found',
        electricityOnlySuffix: 'of monthly electricity the sun could pay for.',
        noneFound: 'This week no animals are losing money against daily feed cost.',
        viewBreakdown: 'View losing animals',
        hideBreakdown: 'Hide breakdown',
        perDay: '/day',
        perWeek: '/week',
        perMonth: '/month',
        solarLineTitle: 'Avoidable grid electricity (Solar Day)',
        openSunTab: 'Open Solar Day',
        avgLitres: '7d avg',
        feedCost: 'Feed share',
        noLosingAnimals: 'Every milking animal is currently covering feed costs.',
      },
      alerts: {
        heading: 'Open alerts',
        empty:
          'No open alerts. Health symptoms, antibiotic milk holds, and sudden yield drops logged by the munshi appear here automatically.',
        markResolved: 'Mark resolved',
        resolving: 'Resolving…',
        tellMunshi: 'Tell munshi',
        farmWide: 'Farm-wide',
        kinds: {
          health: 'Health',
          milk_drop: 'Milk drop',
          treatment: 'Treatment',
          heat: 'Heat',
          cost: 'Feed & cost',
        },
      },
      herd: {
        heading: 'Herd register',
        sortLoss: 'Losing money first',
        sortName: 'By name',
        cols: {
          tag: 'Tag',
          animal: 'Animal',
          breed: 'Breed',
          today: 'Today',
          sevenDay: '7-day trend',
          profitDay: 'Profit / day',
          status: 'Status',
        },
        kinds: {
          cow: 'Cow',
          buffalo: 'Buffalo',
        },
        statuses: {
          milking: 'Milking',
          dry: 'Dry',
          sick: 'Sick',
        },
        holdUntil: 'Milk on hold until',
        empty:
          'No animals in this herd register yet. Add your first cow or buffalo in Settings to track daily profit per animal.',
        viewAll: 'Open full herd register',
        snapshotHeading: 'Herd snapshot',
        animalsUnit: 'animals',
      },
      animalDetail: {
        backToHerd: 'Back to herd',
        profitBreakdown: 'Daily profit math',
        avgLitres7: '7-day average yield',
        milkRevenueDay: 'Milk revenue / day',
        feedCostDay: 'Feed cost share / day',
        netProfitDay: 'Net profit / day',
        holdZeroNote: 'On milk hold — daily revenue counted as Rs 0 until hold expires.',
        costPerLitreLabel: 'Farm cost per litre (7d)',
        editStatusHeading: 'Update animal status',
        statusLabel: 'Status',
        holdDateLabel: 'Milk hold until',
        clearHold: 'Clear hold',
        saveChanges: 'Save status',
        saving: 'Saving…',
        saved: 'Saved to register.',
        timelineHeading: 'Recent 8-day ledger',
        noRecords:
          'No records logged for this animal in the last 8 days. Log a milking or treatment entry from Today or the munshi register.',
        notFound: 'Animal not found in this farm register.',
      },
      settings: {
        heading: 'Farm & herd settings',
        farmSection: 'Farm parameters',
        farmName: 'Farm name',
        district: 'District',
        milkPrice: 'Milk price (PKR / litre)',
        munshiPin: 'Munshi 4-digit PIN',
        saveFarm: 'Save farm settings',
        savingFarm: 'Saving…',
        savedFarm: 'Farm settings saved. Profits updated.',
        qrHeading: 'Munshi register access',
        qrBody: 'Print or share this code with your munshi so daily entries flow straight into this register.',
        farmCodeLabel: 'Farm code',
        joinUrlLabel: 'Munshi link',
        herdSection: 'Add or edit animals',
        addAnimalTitle: 'Add new animal',
        editAnimalTitle: 'Editing animal',
        tag: 'Tag number',
        name: 'Name',
        breed: 'Breed',
        kind: 'Kind',
        status: 'Status',
        holdUntil: 'Milk hold until (optional)',
        saveAnimal: 'Update animal',
        addAnimalBtn: 'Add to herd',
        cancelEdit: 'Cancel',
        editBtn: 'Edit',
        savedAnimal: 'Herd register updated.',
        energySection: 'Solar, tariff & load-shedding',
        solarKw: 'Solar capacity (kW)',
        tariff: 'Electricity tariff (PKR / unit)',
        tariffHelper: 'edit to match your bill',
        outagesLabel: 'Load-shedding windows',
        outageStart: 'From',
        outageEnd: 'To',
        addOutage: 'Add window',
        removeOutage: 'Remove',
        machinesSection: 'Shed machines & loads',
        addMachineTitle: 'Add machine',
        editMachineTitle: 'Editing machine',
        machineName: 'Machine name',
        machineKind: 'Kind',
        machineKw: 'Power (kW)',
        machineHours: 'Run hours',
        machineStart: 'Default start',
        machineFlexible: 'Schedule',
        fixedOption: 'Fixed time',
        flexibleOption: 'Can move',
        saveMachine: 'Update machine',
        addMachineBtn: 'Add machine',
        deleteMachineBtn: 'Delete',
        savedMachine: 'Shed machines updated.',
        noMachines:
          'No shed machines added yet. Add your chiller, tube-well pump, or chaff cutter above to plan your Solar Farm Day.',
        emptyAnimals: 'No animals registered yet. Use the form above to add your first cow or buffalo.',
        freeAnimalLimitReached: 'Free plan allows up to 10 animals. Switch to the Farm plan to add more.',
        dataSourceSection: 'Data source',
        dataSourceLive: 'Live · Supabase',
        dataSourceDemo: 'Demo · on this device',
        switchToDemo: 'Switch to demo mode',
        switchToLive: 'Switch to live mode',
        switchingSource: 'Switching…',
        resetDemoBtn: 'Reset demo data',
        resetDemoDone: 'Demo data reset to Bilal Dairy Farm.',
        liveSwitchNeedsLogin: 'Sign in with your owner account to view the live Supabase farm.',
        liveSwitchOffline: 'Cannot reach Supabase right now. Stay in demo mode until online.',
      },
      sun: {
        heading: 'Your farm’s day, under the sun',
        subheading: 'Move flexible machines into midday solar hours and pre-cool milk before load-shedding hits.',
        optimizeBtn: 'Optimize the day',
        savePlanBtn: 'Save this plan',
        savingPlan: 'Saving plan…',
        savedPlanNote: 'Solar plan saved to farm schedule.',
        resetBtn: 'Reset',
        compareOriginal: 'Compare original',
        showOptimized: 'Show optimized',
        savedPlanActive: 'Showing saved solar plan',
        baselineActive: 'Showing original schedule',
        loadSheddingLabel: 'Load-shedding',
        toWord: 'to',
        canMove: 'can move',
        milkAtRisk: 'milk at risk',
        atRisk: 'at risk',
        protectedTag: 'protected',
        precoolName: 'Chiller pre-cool',
        noLoads: 'Add your shed chiller, tube-well pump, or chaff cutter in Settings to simulate the solar day.',
        beforeLabel: 'Before',
        afterLabel: 'After',
        peakLabel: 'peak',
        lockedTitle: 'Solar Farm Day is part of the Farm plan',
        lockedBody: 'Upgrade from Free (up to 10 animals) to Farm (Rs 4,999/month) to schedule pumps and chillers around solar peak and load-shedding.',
        upgradeBtn: 'Upgrade to Farm',
        metrics: {
          gridUnitsDay: 'Grid units / day',
          rsSavedDay: 'Rs saved / day',
          rsSavedMonth: 'Rs saved / month',
          litresProtected: 'Litres protected',
          costPerLitre: 'Energy cost / litre',
          unitsSuffix: 'kWh',
        },
        kinds: {
          chiller: 'Chiller',
          pump: 'Pump',
          cutter: 'Cutter',
          milking: 'Milking',
          fans: 'Fans',
          other: 'Other',
        },
      },
      brief: {
        timeMarker: '21:00',
        title: "Tonight's brief",
        loading: 'Preparing tonight’s brief…',
        regenerate: 'Regenerate',
        regenerating: 'Regenerating…',
        sendWhatsapp: 'Send to my WhatsApp',
        fallbackNote: 'Register summary (live brief offline)',
        actionsHeading: 'Three actions for tomorrow',
      },
      loading: 'Opening today’s farm register…',
      noFarmTitle: 'No farm connected to this account',
      noFarmBody: 'Create your farm register to track daily milk, feed cost, and alerts.',
      retry: 'Try again',
      quickLog: {
        heading: 'Log today’s update',
        subheading: 'Type or speak a shed update in Urdu, Roman Urdu, or English.',
      },
      arrival: {
        prefixMunshi: 'New from munshi',
        prefixOwner: 'Logged by owner',
        dismiss: 'Dismiss',
      },
      qr: {
        button: 'Show munshi QR',
        title: 'Munshi register QR',
        captionPrefix: 'Scan, PIN',
        captionSuffix: 'tell us what happened on the farm',
        waitingNote: 'Closes automatically when the munshi sends a new entry.',
        close: 'Close',
      },
    },
    munshi: {
      pinTitle: 'Munshi register PIN',
      pinSubtitle: 'Enter the 4-digit PIN for this farm to log milking, feed, and health updates.',
      farmCodeLabel: 'Farm code',
      enterPinBtn: 'Open register',
      checkingPin: 'Opening…',
      wrongPinError: 'Code or PIN is wrong — کوڈ یا پن غلط ہے',
      switchFarm: 'Lock register',
      recentHeading: 'Recent entries',
      noRecent: 'No recent entries yet. Speak or type what happened above to write today’s first register line.',
      tasksHeading: "Today's tasks",
      savedPrefix: 'Saved',
      savedSuffix: 'entries',
    },
    composer: {
      placeholder: 'آج کیا ہوا؟ — What happened today?',
      send: 'Send',
      reading: 'Reading message…',
      micStart: 'Speak update',
      micListening: 'Listening… tap to stop',
      micStop: 'Stop listening',
      micError: 'Could not hear speech clearly. Please type or try again.',
      confirmHeading: 'Check register entries before saving',
      highlightedLabel: 'Matched phrases in your message',
      unmatchedLabel: 'Not matched automatically',
      milkHoldWarningBefore: '’s milk is on hold until',
      milkHoldWarningAfter: '. Do not mix it in the chiller.',
      milkHoldDaysPrefix: 'milk hold',
      milkHoldDaysSuffix: 'days',
      removeLine: 'Remove',
      confirmBtn: 'Confirm',
      savingBtn: 'Saving…',
      editMessageBtn: 'Edit message',
      parseFailedNote: 'Automatic reading could not process that message. Enter the entry below.',
      noRecordsNote: 'No structured entries were detected. Log it manually below or edit the message.',
      manualTitle: 'Manual register entry',
      animalSelect: 'Animal',
      farmWideOption: 'Farm-wide (no specific animal)',
      typeLabel: 'Entry type',
      litresLabel: 'Litres',
      sessionLabel: 'Session',
      morning: 'Morning',
      evening: 'Evening',
      noteLabel: 'Note / symptom / item',
      withdrawalLabel: 'Milk hold (days)',
      amountLabel: 'Total amount (Rs)',
      saveManualBtn: 'Save entry',
      backToMessageBtn: 'Back to message',
      sourceGemini: 'Read by Gemini',
      sourceDevice: 'Read on this phone',
      types: {
        milk: 'Milk',
        health: 'Health',
        treatment: 'Treatment',
        feed: 'Feed',
        expense: 'Expense',
        sale: 'Sale',
        payment: 'Payment',
        vaccination: 'Vaccination',
        breeding: 'Breeding',
      },
    },
  },
  ur: {
    brand: 'سن بارن',
    tagline: 'منشی بولتا ہے۔ مالک پیسہ دیکھتا ہے۔ فارم دھوپ پر چلتا ہے۔',
    nav: {
      story: 'فارم کا ایک دن',
      signIn: 'سائن ان',
      startFree: 'مفت شروع کریں',
      enterDemo: 'ڈیمو فارم دیکھیں',
      backHome: 'کہانی پر واپس',
      signOut: 'سائن آؤٹ',
      openMunshiDemo: 'منشی ڈیمو کھولیں',
    },
    landing: {
      kicker: 'اوکاڑہ · ساہیوال · پتوکی · لاہور',
      headline: 'فارم کا ایک دن، لیٹر اور روپے میں۔',
      subhead:
        'بلال کے پاس اوکاڑہ کے قریب 40 جانور ہیں اور وہ لاہور میں رہتے ہیں۔ منشی کاغذ کے رجسٹر پر حساب رکھتا ہے۔ فجر سے رات تک یہی ہوتا ہے۔',
      scrollPrompt: 'دن کے ساتھ نیچے سکرول کریں',
      chapters: {
        c05: {
          time: '05:00',
          period: 'فجر · اوکاڑہ باڑہ',
          title: 'منشی دودھ دوہنا شروع کرتا ہے۔ بلال لاہور میں سو رہے ہیں۔',
          body: 'شہر جاگنے سے پہلے 40 گائیں اور بھینسیں دوہی جا چکی ہوتی ہیں۔ ہر لیٹر کاپی میں لکھا جاتا ہے اور مالک کو گھنٹوں بعد فون پر خبر ملتی ہے۔',
          registerHeader: 'رجسٹر · صبح کی شفٹ',
          registerLine1: 'نوری (نیلی راوی) — 11.5 L',
          registerLine2: 'چاندنی (ساہیوال) — 9.0 L',
          missedCalls: '6 مسڈ کالز',
        },
        c10: {
          time: '10:00',
          period: 'صبح 10 بجے · چارہ گاہ',
          title: 'چارے کا بل آ گیا۔ کون سا جانور اپنا خرچ نکالتا ہے؟',
          body: 'ونڈا اور سبز چارہ ایک ساتھ تولا جاتا ہے۔ فی جانور حساب نہ ہو تو کم دودھ دینے والے جانور اچھے جانوروں کا منافع کھا جاتے ہیں۔',
          rowLabel: 'ہیرا · ٹیگ #04 · ساہیوال گائے',
          rowDelta: '−Rs 160 روزانہ',
          rowNote: '3.2 لیٹر دودھ بمقابلہ Rs 736 روزانہ چارہ',
        },
        c13: {
          time: '13:00',
          period: 'دوپہر · سولر اور گرڈ',
          title: 'لوڈشیڈنگ۔ 400 لیٹر دودھ گرم چلر میں پڑا ہے۔',
          body: 'عین دوپہر کو 25 کلوواٹ سولر اوپر چمک رہا ہے اور واپڈا بند ہے۔ چلر گرم ہو رہا ہے اور ٹوکہ مشین بھی اسی وقت مانگتی ہے۔',
          outageLabel: 'بجلی بند · 13:00–15:00',
          solarLabel: '25 kW سولر مکمل دھوپ',
          chillerNote: '400 L دودھ ٹینک · چلر کو ترجیح درکار',
        },
        c17: {
          time: '17:00',
          period: 'شام · دوسری دوہائی',
          title: 'شام کی دوہائی۔ رانی کو کل ٹیکہ لگا تھا۔',
          body: 'کاغذ کے صفحات میں دوائی کی مدت گم ہو جاتی ہے۔ ایک بالٹی خراب دودھ پتوکی جانے والا پورا ٹینک ضائع کر سکتا ہے۔',
          animalName: 'رانی · ٹیگ #11',
          treatmentNote: 'اینٹی بائیوٹک · 48 گھنٹے روک',
          holdStamp: 'بدھ تک دودھ روک پر',
        },
        c21: {
          time: '21:00',
          period: 'رات · لاہور دفتر',
          title: 'بلال 10 فون کالز کے بجائے ایک مختصر پیغام پڑھتے ہیں۔',
          body: 'سونے سے پہلے پورا دن صاف نظر آتا ہے: فروخت کے قابل دودھ، روکے گئے جانور، اور باڑے میں کہاں پیسہ ضائع ہو رہا ہے۔',
          briefTitle: 'شام کا فارم رجسٹر خلاصہ',
          briefLine1: 'آج: 382 L قابلِ فروخت (Rs 68,760)۔ رانی بدھ تک روک پر۔',
          briefLine2: 'ہفتہ وار نقصان: ہیرا اور بھولی روزانہ Rs 290 خسارے میں۔',
          briefMeta: 'اوکاڑہ فارم · بند 21:00',
        },
      },
      closing: {
        eyebrow: 'آپ کے باڑے کے لیے تیار',
        oneLiner: 'منشی بولتا ہے۔ مالک پیسہ دیکھتا ہے۔ فارم دھوپ پر چلتا ہے۔',
        enterDemo: 'ڈیمو فارم دیکھیں',
        startFree: 'مفت شروع کریں',
        enteringDemo: 'ڈیمو فارم کھل رہا ہے…',
      },
    },
    backendNotice: {
      title: 'بیک اینڈ ابھی منسلک نہیں ہے',
      body: 'اس پری ویو میں ابھی لائیو Supabase پروجیکٹ کی تفصیلات شامل نہیں کی گئیں۔',
      hint: 'لاگ ان، فارم ریکارڈ اور الرٹس چلانے کے لیے پروجیکٹ URL اور عوامی کلید شامل کریں۔',
      backToStory: 'فارم کہانی پر واپس جائیں',
    },
    auth: {
      loginTitle: 'مالک سائن ان',
      loginSubtitle: 'اپنے فارم کا رجسٹر، لائیو الرٹس اور منافع دیکھیں۔',
      signupTitle: 'اپنا فارم رجسٹر کریں',
      signupSubtitle: '2 منٹ میں باڑے کا حساب شروع کریں۔ شروعات مفت ہے۔',
      email: 'مالک کا ای میل',
      password: 'پاس ورڈ',
      farmName: 'فارم کا نام',
      district: 'ضلع',
      milkPrice: 'دودھ کی قیمت (روپے / لیٹر)',
      solarKw: 'سولر طاقت (kW)',
      tariff: 'بجلی کا ریٹ (روپے / یونٹ)',
      signInBtn: 'رجسٹر کھولیں',
      signingIn: 'کھل رہا ہے…',
      createFarmBtn: 'فارم بنائیں اور آگے بڑھیں',
      creatingFarm: 'فارم بن رہا ہے…',
      enterDemoBtn: 'ڈیمو فارم دیکھیں',
      continueDemoBtn: 'ابھی ڈیمو ڈیٹا کے ساتھ جاری رکھیں',
      demoNote: 'اوکاڑہ کے 18 جانوروں والا بلال کا ڈیمو فارم کھولتا ہے۔',
      noAccount: 'سن بارن پر نئے ہیں؟',
      haveAccount: 'پہلے سے فارم اکاؤنٹ موجود ہے؟',
      goSignup: 'مفت شروع کریں',
      goLogin: 'سائن ان',
      districtPresets: 'فوری انتخاب:',
      errors: {
        invalidCredentials: 'ای میل یا پاس ورڈ درست نہیں ہے۔',
        requiredFields: 'آگے بڑھنے سے پہلے فارم کی تمام معلومات درج کریں۔',
        confirmEmail: 'اکاؤنٹ کی تصدیق کے لیے اپنا ای میل چیک کریں، پھر فارم مکمل کرنے کے لیے سائن ان کریں۔',
        offlineLoginHint: 'اس وقت لائیو سائن ان دستیاب نہیں۔ آپ نیچے ڈیمو فارم کھول سکتے ہیں۔',
        generic: 'رابطے میں مسئلہ آیا۔ براہ کرم دوبارہ کوشش کریں۔',
      },
    },
    dataStatus: {
      live: 'Live · Supabase',
      demo: 'Demo data · works offline',
      offlineCached: 'Offline · showing saved data',
      offlineWaitingPrefix: 'Offline ·',
      offlineWaitingSuffix: 'waiting to sync',
      synced: 'Synced ✓',
      explainLive: 'لائیو سپابیس فارم رجسٹر سے منسلک ہے اور تازہ تبدیلیاں فوراً آتی ہیں۔',
      explainDemo: 'اس فون پر محفوظ بلال ڈیری فارم کے ڈیمو ڈیٹا پر چل رہا ہے۔',
      explainOfflineCached: 'انٹرنیٹ بند ہے؛ آخری محفوظ شدہ فارم رجسٹر دکھایا جا رہا ہے۔',
      explainOfflineOutbox: 'اندراجات اس فون پر محفوظ ہیں اور آن لائن ہوتے ہی خودکار طور پر منتقل ہو جائیں گے۔',
      explainSynced: 'قطار میں موجود اندراجات لائیو رجسٹر میں محفوظ ہو گئے ہیں۔',
    },
    pricing: {
      landingKicker: 'رجسٹر کے مطابق صاف نرخ',
      landingHeading: 'روپوں میں سادہ پلان، اصل باڑوں کے لیے۔',
      landingSubtitle: 'پہلے 10 جانوروں کے ساتھ مفت شروع کریں۔ ریوڑ اور سولر بڑھنے پر پلان بدلیں۔',
      billingHeading: 'فارم پلان اور بلنگ',
      billingSubtitle: 'اپنے باڑے کے جانوروں اور سولر نظام کے مطابق پلان منتخب کریں۔',
      testModeNote: 'ٹیسٹ موڈ، کوئی ادائیگی نہیں لی جا رہی',
      herdUsageLabel: 'رجسٹرڈ جانور',
      currentPlan: 'موجودہ پلان',
      switchPlan: 'پلان بدلیں',
      switching: 'تبدیل ہو رہا ہے…',
      switchedPrefix: 'نیا پلان فعال ہو گیا:',
      managePlan: 'پلان دیکھیں',
      tiers: {
        free: {
          name: 'مفت',
          price: 'Rs 0 / ماہ',
          features: '10 جانوروں تک · منشی ایپ · الرٹس',
          landingCta: 'مفت شروع کریں',
        },
        farm: {
          name: 'فارم',
          price: 'Rs 4,999 / ماہ',
          features: '100 جانوروں تک · فی جانور منافع · سولر فارم ڈے · دودھ حفاظت گارڈ · رات کا خلاصہ',
          landingCta: 'فارم پلان شروع کریں',
        },
        enterprise: {
          name: 'انٹرپرائز',
          price: 'Rs 12,999 / ماہ',
          features: 'متعدد فارمز · کولیکشن سینٹر رپورٹس',
          landingCta: 'انٹرپرائز منتخب کریں',
        },
      },
    },
    app: {
      tabs: {
        today: 'آج',
        alerts: 'الرٹس',
        herd: 'ریوڑ',
        sun: 'دھوپ',
        settings: 'ترتیبات',
      },
      metrics: {
        litresToday: 'آج کا دودھ',
        sellableRevenue: 'آج کی قابلِ فروخت آمدن',
        openAlerts: 'کھلے الرٹس',
      },
      leak: {
        bannerPrefix: 'اس ہفتے سن بارن نے',
        bannerSuffix: 'کا نقصان پکڑا',
        electricityJoin: '… اور',
        electricitySuffix: 'بجلی کے جو سولر ادا کر سکتا ہے',
        electricityOnlyPrefix: 'اس ہفتے سن بارن نے ماہانہ',
        electricityOnlySuffix: 'کی بجلی بچت پکڑی جو دھوپ ادا کر سکتی ہے۔',
        noneFound: 'اس ہفتے کوئی جانور روزانہ چارے سے کم کمائی نہیں کر رہا۔',
        viewBreakdown: 'خسارے والے جانور دیکھیں',
        hideBreakdown: 'تفصیل بند کریں',
        perDay: '/دن',
        perWeek: '/ہفتہ',
        perMonth: '/ماہ',
        solarLineTitle: 'قابلِ بچت گرڈ بجلی (سولر دن)',
        openSunTab: 'سولر دن کھولیں',
        avgLitres: '7 دن اوسط',
        feedCost: 'چارہ حصہ',
        noLosingAnimals: 'اس وقت ہر دودھ والا جانور اپنا چارہ نکال رہا ہے۔',
      },
      alerts: {
        heading: 'کھلے الرٹس',
        empty:
          'اس وقت کوئی کھلا الرٹ نہیں ہے۔ منشی کی جانب سے بخار، دودھ کی کمی یا علاج کا اندراج خودکار طور پر یہاں ظاہر ہوتا ہے۔',
        markResolved: 'حل شدہ نشان لگائیں',
        resolving: 'محفوظ ہو رہا ہے…',
        tellMunshi: 'منشی کو بتائیں',
        farmWide: 'پورا فارم',
        kinds: {
          health: 'صحت',
          milk_drop: 'دودھ میں کمی',
          treatment: 'علاج',
          heat: 'ہیٹ',
          cost: 'چارہ و خرچ',
        },
      },
      herd: {
        heading: 'ریوڑ رجسٹر',
        sortLoss: 'خسارے والے پہلے',
        sortName: 'نام کے مطابق',
        cols: {
          tag: 'ٹیگ',
          animal: 'جانور',
          breed: 'نسل',
          today: 'آج',
          sevenDay: '7 دن رجحان',
          profitDay: 'منافع / دن',
          status: 'حالت',
        },
        kinds: {
          cow: 'گائے',
          buffalo: 'بھینس',
        },
        statuses: {
          milking: 'دودھ والی',
          dry: 'خشک',
          sick: 'بیمار',
        },
        holdUntil: 'دودھ روک تا',
        empty:
          'ابھی اس ریوڑ میں کوئی جانور درج نہیں ہے۔ فی جانور منافع دیکھنے کے لیے ترتیبات میں پہلا جانور شامل کریں۔',
        viewAll: 'مکمل ریوڑ رجسٹر کھولیں',
        snapshotHeading: 'ریوڑ کا خلاصہ',
        animalsUnit: 'جانور',
      },
      animalDetail: {
        backToHerd: 'ریوڑ پر واپس',
        profitBreakdown: 'روزانہ منافع کا حساب',
        avgLitres7: '7 دن اوسط دودھ',
        milkRevenueDay: 'دودھ آمدن / دن',
        feedCostDay: 'چارہ خرچ / دن',
        netProfitDay: 'خالص منافع / دن',
        holdZeroNote: 'دودھ روک پر ہے — روک ختم ہونے تک آمدن Rs 0 شمار ہوگی۔',
        costPerLitreLabel: 'فارم لاگت فی لیٹر (7 دن)',
        editStatusHeading: 'جانور کی حالت بدلیں',
        statusLabel: 'حالت',
        holdDateLabel: 'دودھ روک کی آخری تاریخ',
        clearHold: 'روک ختم کریں',
        saveChanges: 'حالت محفوظ کریں',
        saving: 'محفوظ ہو رہا ہے…',
        saved: 'رجسٹر میں محفوظ ہو گیا۔',
        timelineHeading: 'گزشتہ 8 دن کا کھاتہ',
        noRecords:
          'گزشتہ 8 دنوں میں اس جانور کا کوئی ریکارڈ نہیں ملا۔ آج کے صفحے یا منشی رجسٹر سے دودھ یا علاج درج کریں۔',
        notFound: 'یہ جانور اس فارم رجسٹر میں موجود نہیں ہے۔',
      },
      settings: {
        heading: 'فارم اور ریوڑ کی ترتیبات',
        farmSection: 'فارم کی تفصیلات',
        farmName: 'فارم کا نام',
        district: 'ضلع',
        milkPrice: 'دودھ کی قیمت (روپے / لیٹر)',
        munshiPin: 'منشی 4 ہندسوں کا پن',
        saveFarm: 'ترتیبات محفوظ کریں',
        savingFarm: 'محفوظ ہو رہا ہے…',
        savedFarm: 'فارم ترتیبات محفوظ ہو گئیں۔ منافع اپڈیٹ ہو گیا۔',
        qrHeading: 'منشی رجسٹر رسائی',
        qrBody: 'یہ کوڈ پرنٹ کریں یا منشی کو بھیجیں تاکہ روزانہ کا اندراج سیدھا یہاں آئے۔',
        farmCodeLabel: 'فارم کوڈ',
        joinUrlLabel: 'منشی لنک',
        herdSection: 'جانور شامل یا تبدیل کریں',
        addAnimalTitle: 'نیا جانور شامل کریں',
        editAnimalTitle: 'جانور میں تبدیلی',
        tag: 'ٹیگ نمبر',
        name: 'نام',
        breed: 'نسل',
        kind: 'قسم',
        status: 'حالت',
        holdUntil: 'دودھ روک تاریخ (اختیاری)',
        saveAnimal: 'جانور محفوظ کریں',
        addAnimalBtn: 'ریوڑ میں شامل کریں',
        cancelEdit: 'منسوخ',
        editBtn: 'تبدیل کریں',
        savedAnimal: 'ریوڑ رجسٹر اپڈیٹ ہو گیا۔',
        energySection: 'سولر، بجلی ریٹ اور لوڈشیڈنگ',
        solarKw: 'سولر طاقت (kW)',
        tariff: 'بجلی کا ریٹ (روپے / یونٹ)',
        tariffHelper: 'اپنے بل کے مطابق تبدیل کریں',
        outagesLabel: 'لوڈشیڈنگ کے اوقات',
        outageStart: 'شروع',
        outageEnd: 'ختم',
        addOutage: 'وقفہ شامل کریں',
        removeOutage: 'ہٹائیں',
        machinesSection: 'باڑے کی مشینیں',
        addMachineTitle: 'نئی مشین شامل کریں',
        editMachineTitle: 'مشین میں تبدیلی',
        machineName: 'مشین کا نام',
        machineKind: 'قسم',
        machineKw: 'طاقت (kW)',
        machineHours: 'گھنٹے',
        machineStart: 'معمول کا وقت',
        machineFlexible: 'ترتیب',
        fixedOption: 'مقرر وقت',
        flexibleOption: 'وقت بدل سکتا ہے',
        saveMachine: 'مشین محفوظ کریں',
        addMachineBtn: 'مشین شامل کریں',
        deleteMachineBtn: 'حذف کریں',
        savedMachine: 'مشینوں کی فہرست اپڈیٹ ہو گئی۔',
        noMachines:
          'ابھی کوئی مشین شامل نہیں ہے۔ سولر فارم ڈے چلانے کے لیے اوپر چلر، ٹیوب ویل پمپ یا ٹوکہ مشین شامل کریں۔',
        emptyAnimals: 'ابھی کوئی جانور درج نہیں ہے۔ پہلا جانور شامل کرنے کے لیے اوپر دیا گیا فارم پُر کریں۔',
        freeAnimalLimitReached: 'مفت پلان میں زیادہ سے زیادہ 10 جانور شامل ہو سکتے ہیں۔ مزید جانوروں کے لیے فارم پلان منتخب کریں۔',
        dataSourceSection: 'ڈیٹا سورس',
        dataSourceLive: 'Live · Supabase',
        dataSourceDemo: 'Demo · on this device',
        switchToDemo: 'ڈیمو موڈ پر جائیں',
        switchToLive: 'لائیو موڈ پر جائیں',
        switchingSource: 'تبدیل ہو رہا ہے…',
        resetDemoBtn: 'ڈیمو ڈیٹا ری سیٹ کریں',
        resetDemoDone: 'ڈیمو ڈیٹا بلال ڈیری فارم کی اصل حالت پر بحال ہو گیا۔',
        liveSwitchNeedsLogin: 'لائیو سپابیس فارم دیکھنے کے لیے اپنے مالک اکاؤنٹ سے سائن ان کریں۔',
        liveSwitchOffline: 'اس وقت سپابیس دستیاب نہیں ہے۔ آن لائن ہونے تک ڈیمو موڈ استعمال کریں۔',
      },
      sun: {
        heading: 'دھوپ کے نیچے آپ کے فارم کا دن',
        subheading: 'چلنے والی مشینوں کو دوپہر کی دھوپ میں منتقل کریں اور لوڈشیڈنگ سے پہلے دودھ ٹھنڈا کریں۔',
        optimizeBtn: 'دن کو بہتر بنائیں',
        savePlanBtn: 'یہ پلان محفوظ کریں',
        savingPlan: 'محفوظ ہو رہا ہے…',
        savedPlanNote: 'سولر پلان فارم شیڈول میں محفوظ ہو گیا۔',
        resetBtn: 'اصل پر واپس',
        compareOriginal: 'پہلے والا دیکھیں',
        showOptimized: 'بہتر پلان دیکھیں',
        savedPlanActive: 'محفوظ شدہ سولر پلان دکھایا جا رہا ہے',
        baselineActive: 'پہلے والا شیڈول دکھایا جا رہا ہے',
        loadSheddingLabel: 'لوڈشیڈنگ',
        toWord: 'تا',
        canMove: 'بدل سکتی ہے',
        milkAtRisk: 'دودھ خطرے میں',
        atRisk: 'بجلی بند',
        protectedTag: 'محفوظ',
        precoolName: 'چلر پری کول',
        noLoads: 'سولر دن دیکھنے کے لیے ترتیبات میں چلر، ٹیوب ویل یا ٹوکہ مشین شامل کریں۔',
        beforeLabel: 'پہلے',
        afterLabel: 'بعد میں',
        peakLabel: 'زیادہ سے زیادہ',
        lockedTitle: 'سولر فارم ڈے فارم پلان میں شامل ہے',
        lockedBody: 'پمپ اور چلر کو سولر دھوپ اور لوڈشیڈنگ کے مطابق چلانے کے لیے مفت پلان سے فارم پلان (Rs 4,999 / ماہ) پر جائیں۔',
        upgradeBtn: 'فارم پلان پر جائیں',
        metrics: {
          gridUnitsDay: 'گرڈ یونٹ / دن',
          rsSavedDay: 'روزانہ بچت',
          rsSavedMonth: 'ماہانہ بچت',
          litresProtected: 'محفوظ دودھ',
          costPerLitre: 'بجلی خرچ / لیٹر',
          unitsSuffix: 'kWh',
        },
        kinds: {
          chiller: 'چلر',
          pump: 'پمپ',
          cutter: 'ٹوکہ',
          milking: 'دوہائی',
          fans: 'پنکھے',
          other: 'دیگر',
        },
      },
      brief: {
        timeMarker: '21:00',
        title: 'آج رات کا خلاصہ',
        loading: 'آج رات کا خلاصہ تیار ہو رہا ہے…',
        regenerate: 'دوبارہ بنائیں',
        regenerating: 'بن رہا ہے…',
        sendWhatsapp: 'اپنے واٹس ایپ پر بھیجیں',
        fallbackNote: 'رجسٹر خلاصہ (لائیو سروس دستیاب نہیں)',
        actionsHeading: 'کل کے تین اہم کام',
      },
      loading: 'آج کا فارم رجسٹر کھل رہا ہے…',
      noFarmTitle: 'اس اکاؤنٹ سے کوئی فارم منسلک نہیں',
      noFarmBody: 'روزانہ دودھ، چارے اور الرٹس دیکھنے کے لیے اپنا فارم بنائیں۔',
      retry: 'دوبارہ کوشش کریں',
      quickLog: {
        heading: 'آج کا اندراج لکھیں',
        subheading: 'اردو، رومن اردو یا انگریزی میں فارم کی بات لکھیں یا بولیں۔',
      },
      arrival: {
        prefixMunshi: 'منشی کی جانب سے نیا اندراج',
        prefixOwner: 'مالک کا نیا اندراج',
        dismiss: 'بند کریں',
      },
      qr: {
        button: 'منشی QR دکھائیں',
        title: 'منشی رجسٹر QR',
        captionPrefix: 'اسکین کریں، پن',
        captionSuffix: 'بتائیں آج فارم پر کیا ہوا',
        waitingNote: 'منشی کا نیا اندراج آتے ہی یہ سکرین خود بند ہو جائے گی۔',
        close: 'بند کریں',
      },
    },
    munshi: {
      pinTitle: 'منشی رجسٹر پن',
      pinSubtitle: 'اس فارم کا 4 ہندسوں کا پن درج کریں تاکہ دودھ، چارے اور علاج کا اندراج ہو سکے۔',
      farmCodeLabel: 'فارم کوڈ',
      enterPinBtn: 'رجسٹر کھولیں',
      checkingPin: 'کھل رہا ہے…',
      wrongPinError: 'کوڈ یا پن غلط ہے — Code or PIN is wrong',
      switchFarm: 'رجسٹر بند کریں',
      recentHeading: 'حالیہ اندراجات',
      noRecent: 'ابھی کوئی اندراج نہیں ہوا۔ آج کا پہلا اندراج لکھنے کے لیے اوپر بولیں یا تحریر لکھیں۔',
      tasksHeading: 'آج کے کام',
      savedPrefix: 'محفوظ ہوئے:',
      savedSuffix: 'اندراجات',
    },
    composer: {
      placeholder: 'آج کیا ہوا؟ — What happened today?',
      send: 'بھیجیں',
      reading: 'تحریر پڑھی جا رہی ہے…',
      micStart: 'بول کر لکھوائیں',
      micListening: 'سن رہے ہیں… روکنے کے لیے دبائیں',
      micStop: 'سننا بند کریں',
      micError: 'آواز واضح سمجھ نہیں آئی۔ براہ کرم لکھ دیں یا دوبارہ بولیں۔',
      confirmHeading: 'محفوظ کرنے سے پہلے اندراجات چیک کریں',
      highlightedLabel: 'آپ کی تحریر میں پہچانے گئے جملے',
      unmatchedLabel: 'جو بات الگ سے سمجھ نہیں آئی',
      milkHoldWarningBefore: 'کا دودھ اس تاریخ تک روک پر ہے:',
      milkHoldWarningAfter: '۔ اسے چلر میں شامل نہ کریں۔',
      milkHoldDaysPrefix: 'دودھ روک',
      milkHoldDaysSuffix: 'دن',
      removeLine: 'ہٹائیں',
      confirmBtn: 'تصدیق کریں',
      savingBtn: 'محفوظ ہو رہا ہے…',
      editMessageBtn: 'تحریر بدلیں',
      parseFailedNote: 'خودکار نظام تحریر نہیں پڑھ سکا۔ نیچے ہاتھ سے اندراج درج کریں۔',
      noRecordsNote: 'کوئی واضح اندراج نہیں ملا۔ نیچے ہاتھ سے درج کریں یا تحریر بدلیں۔',
      manualTitle: 'دستی رجسٹر اندراج',
      animalSelect: 'جانور',
      farmWideOption: 'پورا فارم (کسی ایک جانور کا نہیں)',
      typeLabel: 'قسم',
      litresLabel: 'لیٹر',
      sessionLabel: 'وقت',
      morning: 'صبح',
      evening: 'شام',
      noteLabel: 'تفصیل / علامت / چیز',
      withdrawalLabel: 'دودھ روک (دن)',
      amountLabel: 'کل رقم (روپے)',
      saveManualBtn: 'اندراج محفوظ کریں',
      backToMessageBtn: 'تحریر پر واپس',
      sourceGemini: 'Read by Gemini',
      sourceDevice: 'Read on this phone',
      types: {
        milk: 'دودھ',
        health: 'صحت',
        treatment: 'علاج',
        feed: 'چارہ',
        expense: 'خرچ',
        sale: 'فروخت',
        payment: 'ادائیگی',
        vaccination: 'ٹیکہ کاری',
        breeding: 'نسل کشی',
      },
    },
  },
};
