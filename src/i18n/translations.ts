import type { FarmLanguage } from '../types/farm';

export interface Translations {
  brand: string;
  tagline: string;
  nav: {
    story: string;
    howItWorks: string;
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
    heroActions: {
      enterDemo: string;
      openMunshiApp: string;
      seeSolarDay: string;
    };
    judgeSummary: {
      kicker: string;
      whoPaysLabel: string;
      whoPaysValue: string;
      whatHurtsLabel: string;
      whatHurtsValue: string;
      whyPayLabel: string;
      whyPayValue: string;
      whyBetterLabel: string;
      whyBetterValue: string;
    };
    businessCase: {
      kicker: string;
      heading: string;
      subtitle: string;
      sliderLabel: string;
      animalsUnit: string;
      lossStoppedLabel: string;
      subscriptionLabel: string;
      netGainLabel: string;
      paybackSuffix: string;
      daysUnit: string;
      freePlanLabel: string;
      farmPlanLabel: string;
      enterprisePlanLabel: string;
      perMonth: string;
      scaleKicker: string;
      scaleCols: {
        wedgeTitle: string;
        wedgeBody: string;
        roiTitle: string;
        roiBody: string;
        expansionTitle: string;
        expansionBody: string;
      };
    };
  };
  meta: {
    landing: string;
    howItWorks: string;
    login: string;
    signup: string;
    munshi: string;
    today: string;
    herd: string;
    money: string;
    sun: string;
    health: string;
    animal: string;
    settings: string;
    billing: string;
  };
  errorBoundary: {
    tag: string;
    title: string;
    body: string;
    tryAgain: string;
    openDemo: string;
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
      herd: string;
      money: string;
      sun: string;
      health: string;
      settings: string;
      alerts: string;
    };
    metrics: {
      litresToday: string;
      sellableRevenue: string;
      openAlerts: string;
      solarSavedMonth: string;
    };
    ai: {
      sourceGemini: string;
      sourceDevice: string;
      adviceBtn: string;
      reviewBtn: string;
      buyerAdviceBtn: string;
      solarExplainBtn: string;
      sendToMunshi: string;
      refresh: string;
      loading: string;
    };
    todaySun: {
      title: string;
      nextOutagePrefix: string;
      noOutageLeft: string;
      openCommandCenter: string;
      solarNowLabel: string;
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
      dieselLineTitle: string;
      middlemanLineTitle: string;
      openSunTab: string;
      openMoneyTab: string;
      avgLitres: string;
      feedCost: string;
      noLosingAnimals: string;
      paybackNote: string;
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
      searchPlaceholder: string;
      addAnimalToggle: string;
      addAnimalHeading: string;
      lactationLabel: string;
      lastCalvingLabel: string;
      addSaveBtn: string;
      filters: {
        all: string;
        milking: string;
        pregnant: string;
        inseminated: string;
        dry: string;
        sick: string;
        hold: string;
        losing: string;
      };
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
      stages: {
        milking: string;
        pregnant: string;
        inseminated: string;
        dry: string;
      };
      holdUntil: string;
      empty: string;
      emptyFiltered: string;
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
      milkChartTitle: string;
      morningLegend: string;
      eveningLegend: string;
      breedingTitle: string;
      stageLabel: string;
      lactationLabel: string;
      lastCalvingLabel: string;
      heatExpectedLabel: string;
      pregCheckDueLabel: string;
      dueDateLabel: string;
      dryOffDateLabel: string;
      inDaysPrefix: string;
      daysAgoSuffix: string;
      todayWord: string;
      logHeatBtn: string;
      logInsemBtn: string;
      confirmPregBtn: string;
      logCalvingBtn: string;
      breedingSaved: string;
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
      weatherLabel: string;
      weathers: {
        sunny: string;
        hazy: string;
        cloudy: string;
      };
      batteryLabel: string;
      batteryRunsOut: string;
      batteryLasts: string;
      batteryPeak: string;
      editControlsToggle: string;
      hideControlsToggle: string;
      sendPlanBtn: string;
      metrics: {
        solarTodayKwh: string;
        gridUnitsDay: string;
        rsSavedDay: string;
        rsSavedMonth: string;
        litresProtected: string;
        costPerLitre: string;
        dieselAvoidedMonth: string;
        genHoursAvoided: string;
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
    money: {
      heading: string;
      subheading: string;
      milkSheetTitle: string;
      milkSheetHint: string;
      yesterdayLabel: string;
      totalLabel: string;
      tapToLog: string;
      buyersTitle: string;
      colBuyer: string;
      colLitresWeek: string;
      colRate: string;
      colBilled: string;
      colPaid: string;
      colOwed: string;
      recordSaleBtn: string;
      recordPaymentBtn: string;
      editBuyersBtn: string;
      saveBuyersBtn: string;
      saleLitresLabel: string;
      saleRateLabel: string;
      buyerSelectLabel: string;
      paymentAmountLabel: string;
      buyerTermsLabel: string;
      saleSaved: string;
      paymentSaved: string;
      buyersSaved: string;
      middlemanTitle: string;
      middlemanLeftPrefix: string;
      middlemanLeftSuffix: string;
      middlemanBestNote: string;
      pnlTitle: string;
      pnlRevenue: string;
      pnlFeed: string;
      pnlExpenses: string;
      pnlGridEnergy: string;
      pnlNetProfit: string;
      pnlCostPerLitre: string;
      pnlProfitPerAnimalDay: string;
      creditTitle: string;
      creditSubtitle: string;
      creditBase: string;
      creditFactors: {
        consistency: string;
        profitMargin: string;
        vaccination: string;
        paymentRegularity: string;
      };
      downloadStatementBtn: string;
      statementTitle: string;
      weeklyReportBtn: string;
    };
    health: {
      heading: string;
      subheading: string;
      vaccinesTitle: string;
      lastGivenLabel: string;
      nextDueLabel: string;
      notLoggedYet: string;
      markDoneBtn: string;
      markingDone: string;
      vaccineMarked: string;
      statusOverdue: string;
      statusDueSoon: string;
      statusOk: string;
      overdueBy: string;
      dueIn: string;
      holdsTitle: string;
      noHolds: string;
      clearHoldBtn: string;
      breedingCalTitle: string;
      noBreedingEvents: string;
      calKinds: {
        heat: string;
        pregnancy_check: string;
        dry_off: string;
        calving: string;
      };
      diseaseWatchTitle: string;
      pickAnimalLabel: string;
      reportLumpy: string;
      reportMastitis: string;
      reportFever: string;
      diseaseReported: string;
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
    presenter: {
      button: string;
      shortcutHint: string;
      title: string;
      captionPrefix: string;
      captionSuffix: string;
      close: string;
      litresToday: string;
      openAlerts: string;
      solarSavedMonth: string;
      recordsToday: string;
      waitingNote: string;
    };
    pwa: {
      installBtn: string;
      installIosBtn: string;
      iosTitle: string;
      iosSteps: string;
      sectionTitle: string;
      installedNote: string;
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
    examplesLabel: string;
    examples: string[];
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
  howItWorks: {
    back: string;
    kicker: string;
    title: string;
    subtitle: string;
    jump: {
      impact: string;
      architecture: string;
      algorithms: string;
      inclusion: string;
    };
    impact: {
      index: string;
      title: string;
      lead: string;
      colMetric: string;
      colPaper: string;
      colSunBarn: string;
      rows: {
        metric: string;
        paper: string;
        sunbarn: string;
      }[];
    };
    architecture: {
      index: string;
      title: string;
      lead: string;
      diagramAriaLabel: string;
      stages: {
        step: string;
        title: string;
        detail: string;
      }[];
    };
    algorithms: {
      index: string;
      title: string;
      lead: string;
      unitTitle: string;
      unitFormula: string;
      unitNote: string;
      solarTitle: string;
      solarFormula: string;
      solarSteps: string[];
    };
    inclusion: {
      index: string;
      title: string;
      lead: string;
      items: {
        label: string;
        detail: string;
      }[];
    };
  };
}

export const TRANSLATIONS: Record<FarmLanguage, Translations> = {
  en: {
    brand: 'SunBarn',
    tagline: 'The munshi talks. The owner sees money. The farm runs on the sun.',
    nav: {
      story: 'A Day on the Farm',
      howItWorks: 'How it works',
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
        'Zero new hardware and zero staff training. Your munshi speaks Urdu voice notes like WhatsApp—you see daily profit, milk safety, and solar savings in rupees.',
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
      heroActions: {
        enterDemo: 'Enter demo farm',
        openMunshiApp: 'Open munshi app',
        seeSolarDay: 'See the solar day',
      },
      judgeSummary: {
        kicker: 'In one glance',
        whoPaysLabel: 'Who pays',
        whoPaysValue: 'Dairy farm owners with 20–150 animals.',
        whatHurtsLabel: 'What hurts',
        whatHurtsValue: 'Milk, money, and electricity are invisible and leak every day.',
        whyPayLabel: 'Why pay',
        whyPayValue: 'One saved batch of milk or one losing animal found pays for months.',
        whyBetterLabel: "Why it's better",
        whyBetterValue: 'Zero hardware or forms: the munshi speaks Urdu, the shed runs on the sun, and it works offline.',
      },
      businessCase: {
        kicker: 'Farm Economics · Built to Pay for Itself',
        heading: 'Farm Economics · Built to Pay for Itself',
        subtitle:
          'Stop silent milk contamination, underperforming feed hogs, and peak-hour grid bills without buying sensors.',
        sliderLabel: 'Milking animals on farm',
        animalsUnit: 'animals',
        lossStoppedLabel: 'Estimated monthly loss stopped',
        subscriptionLabel: 'SunBarn subscription cost',
        netGainLabel: 'Net monthly profit gained',
        paybackSuffix: 'return · pays for itself in',
        daysUnit: 'days',
        freePlanLabel: 'Free tier',
        farmPlanLabel: 'Farm tier',
        enterprisePlanLabel: 'Enterprise tier',
        perMonth: '/mo',
        scaleKicker: 'Farm Advantage',
        scaleCols: {
          wedgeTitle: 'Zero-Hardware Voice',
          wedgeBody: 'Works on any basic Android phone via Urdu voice & WhatsApp—no sensors or capex.',
          roiTitle: 'Proven Farm ROI',
          roiBody: 'Average 40-animal farm recovers Rs 54,000/mo in saved milk, feed math, and solar timing.',
          expansionTitle: 'Living Farm Ledger',
          expansionBody: 'Verified daily milk & feed ledgers unlock fair buyer rates and bank-ready statements.',
        },
      },
    },
    meta: {
      landing: 'SunBarn — Dairy Farm Profit, Milk Safety & Solar Operations',
      howItWorks: 'How It Works · SunBarn',
      login: 'Sign in · SunBarn',
      signup: 'Start free · SunBarn',
      munshi: 'Munshi · SunBarn',
      today: 'Today · SunBarn',
      herd: 'Herd · SunBarn',
      money: 'Milk & Money · SunBarn',
      sun: 'Sun · SunBarn',
      health: 'Health · SunBarn',
      animal: 'Animal · SunBarn',
      settings: 'Settings · SunBarn',
      billing: 'Billing · SunBarn',
    },
    errorBoundary: {
      tag: 'Register recovery',
      title: 'This page hit an unexpected pause.',
      body: 'Your farm records are safe on this device. Retry loading this screen or open the offline demo farm.',
      tryAgain: 'Try again',
      openDemo: 'Open demo data',
    },
    backendNotice: {
      title: 'Demo environment offline · Check connection',
      body: 'Live cloud sync is not configured in this preview yet.',
      hint: 'Check your connection or open the instant demo farm to explore live calculations on this device.',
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
      demoNote: 'Opens Bilal’s 18-animal Okara demo farm instantly.',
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
      live: 'Live · Synced',
      demo: 'Demo data · works offline',
      offlineCached: 'Offline · showing saved data',
      offlineWaitingPrefix: 'Offline ·',
      offlineWaitingSuffix: 'waiting to sync',
      synced: 'Synced ✓',
      explainLive: 'Connected to your live farm ledger with instant real-time updates.',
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
        today: '05:00 Today',
        herd: '06:00 Herd',
        money: '10:00 Milk & Money',
        sun: '12:00 Sun',
        health: '17:00 Health',
        settings: 'Settings',
        alerts: 'Alerts',
      },
      metrics: {
        litresToday: 'Litres today',
        sellableRevenue: 'Sellable revenue today',
        openAlerts: 'Open alerts',
        solarSavedMonth: 'Sun saves / month',
      },
      ai: {
        sourceGemini: 'Gemini',
        sourceDevice: 'On-device',
        adviceBtn: 'AI advice',
        reviewBtn: 'AI review',
        buyerAdviceBtn: 'AI buyer advice',
        solarExplainBtn: 'Explain this plan',
        sendToMunshi: 'Send to munshi on WhatsApp',
        refresh: 'Refresh',
        loading: 'Thinking…',
      },
      todaySun: {
        title: '12:00 · Today under the sun',
        nextOutagePrefix: 'Next load-shedding',
        noOutageLeft: 'No load-shedding windows scheduled',
        openCommandCenter: 'Open Solar Command Center',
        solarNowLabel: 'solar now',
      },
      leak: {
        bannerPrefix: 'This week SunBarn found',
        bannerSuffix: 'leaking',
        electricityJoin: '… and',
        electricitySuffix: 'a month in avoidable grid + diesel cost',
        electricityOnlyPrefix: 'This week SunBarn found',
        electricityOnlySuffix: 'a month in avoidable grid + diesel cost.',
        noneFound: 'This week no animals are losing money against daily feed cost.',
        viewBreakdown: 'View losing animals',
        hideBreakdown: 'Hide breakdown',
        perDay: '/day',
        perWeek: '/week',
        perMonth: '/month',
        solarLineTitle: 'Grid bill saved (Solar Day)',
        dieselLineTitle: 'Avoidable generator diesel',
        middlemanLineTitle: 'Middleman rate gap (milk buyers)',
        openSunTab: 'Open Solar Day',
        openMoneyTab: 'Open Milk & Money',
        avgLitres: '7d avg',
        feedCost: 'Feed share',
        noLosingAnimals: 'Every milking animal is currently covering feed costs.',
        paybackNote: '',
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
        searchPlaceholder: 'Search name or tag…',
        addAnimalToggle: 'Add animal',
        addAnimalHeading: 'Add new animal to herd',
        lactationLabel: 'Lactation #',
        lastCalvingLabel: 'Last calving',
        addSaveBtn: 'Save animal',
        filters: {
          all: 'All',
          milking: 'Milking',
          pregnant: 'Pregnant',
          inseminated: 'Inseminated',
          dry: 'Dry',
          sick: 'Sick',
          hold: 'Milk on hold',
          losing: 'Losing money',
        },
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
        stages: {
          milking: 'Milking',
          pregnant: 'Pregnant',
          inseminated: 'Inseminated',
          dry: 'Dry',
        },
        holdUntil: 'Milk on hold until',
        empty:
          'No animals in this herd register yet. Add your first cow or buffalo above to track daily profit per animal.',
        emptyFiltered: 'No animals match that filter or search.',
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
        timelineHeading: 'Health, breeding & milk ledger',
        noRecords:
          'No records logged for this animal yet. Log a milking or treatment entry from Today or the munshi register.',
        notFound: 'Animal not found in this farm register.',
        milkChartTitle: '14-day morning vs evening milk (L)',
        morningLegend: 'Morning',
        eveningLegend: 'Evening',
        breedingTitle: 'Breeding & calving cycle',
        stageLabel: 'Breeding stage',
        lactationLabel: 'Lactation',
        lastCalvingLabel: 'Last calving',
        heatExpectedLabel: 'Next heat expected',
        pregCheckDueLabel: 'Pregnancy check due',
        dueDateLabel: 'Calving due date',
        dryOffDateLabel: 'Dry-off target',
        inDaysPrefix: 'in',
        daysAgoSuffix: 'd ago',
        todayWord: 'today',
        logHeatBtn: 'Log heat',
        logInsemBtn: 'Log insemination',
        confirmPregBtn: 'Confirm pregnancy',
        logCalvingBtn: 'Log calving',
        breedingSaved: 'Breeding record saved.',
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
        dataSourceLive: 'Live · Cloud Sync',
        dataSourceDemo: 'Demo · on this device',
        switchToDemo: 'Switch to demo mode',
        switchToLive: 'Switch to live mode',
        switchingSource: 'Switching…',
        resetDemoBtn: 'Reset demo data',
        resetDemoDone: 'Demo data reset to Bilal Dairy Farm.',
        liveSwitchNeedsLogin: 'Sign in with your owner account to view your live farm ledger.',
        liveSwitchOffline: 'Cannot reach live sync right now. Stay in demo mode until online.',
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
        noLoads: 'Add your shed chiller, tube-well pump, or chaff cutter below to simulate the solar day.',
        beforeLabel: 'Before',
        afterLabel: 'After',
        peakLabel: 'peak',
        lockedTitle: 'Solar Farm Day is part of the Farm plan',
        lockedBody: 'Upgrade from Free (up to 10 animals) to Farm (Rs 4,999/month) to schedule pumps and chillers around solar peak and load-shedding.',
        upgradeBtn: 'Upgrade to Farm',
        weatherLabel: 'Sky condition',
        weathers: {
          sunny: 'Sunny (×1.0)',
          hazy: 'Hazy / smog (×0.7)',
          cloudy: 'Cloudy / monsoon (×0.4)',
        },
        batteryLabel: 'Battery reserve',
        batteryRunsOut: 'Runs out at',
        batteryLasts: 'Covers evening outage',
        batteryPeak: 'Peak stored',
        editControlsToggle: 'Edit outages & machines',
        hideControlsToggle: 'Hide editors',
        sendPlanBtn: 'Send plan to munshi',
        metrics: {
          solarTodayKwh: 'Solar energy today',
          gridUnitsDay: 'Grid units saved / day',
          rsSavedDay: 'Grid bill saved / day',
          rsSavedMonth: 'Grid bill saved / month',
          litresProtected: 'Spoilage prevented',
          costPerLitre: 'Energy cost / litre',
          dieselAvoidedMonth: 'Diesel saved / month',
          genHoursAvoided: 'Generator hours saved',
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
      money: {
        heading: 'Milk & money ledger',
        subheading: 'Daily parlour sheet, buyer balances, middleman gap, monthly profit, and bank-ready farm credit score.',
        milkSheetTitle: "Today's milk sheet",
        milkSheetHint: 'Tap any cell to log or add morning/evening litres. Updates Today immediately.',
        yesterdayLabel: 'Yesterday',
        totalLabel: 'Total',
        tapToLog: 'Tap',
        buyersTitle: 'Buyers ledger',
        colBuyer: 'Buyer',
        colLitresWeek: 'Litres (7d)',
        colRate: 'Rate',
        colBilled: 'Billed',
        colPaid: 'Paid',
        colOwed: 'Owed',
        recordSaleBtn: 'Record sale',
        recordPaymentBtn: 'Record payment',
        editBuyersBtn: 'Edit buyers',
        saveBuyersBtn: 'Save buyers',
        saleLitresLabel: 'Litres sold',
        saleRateLabel: 'Rate (Rs / L)',
        buyerSelectLabel: 'Buyer',
        paymentAmountLabel: 'Amount received (Rs)',
        buyerTermsLabel: 'Terms',
        saleSaved: 'Milk sale logged to buyer ledger.',
        paymentSaved: 'Payment recorded.',
        buyersSaved: 'Buyer rates updated.',
        middlemanTitle: 'Middleman rate gap',
        middlemanLeftPrefix: 'a month left on the table vs',
        middlemanLeftSuffix: 'rate',
        middlemanBestNote: 'Already selling to your highest-rate buyer.',
        pnlTitle: "This month's profit & loss",
        pnlRevenue: 'Milk revenue',
        pnlFeed: 'Feed & fodder',
        pnlExpenses: 'Vet & other expenses',
        pnlGridEnergy: 'Grid electricity (solar plan)',
        pnlNetProfit: 'Net profit',
        pnlCostPerLitre: 'Cost per litre',
        pnlProfitPerAnimalDay: 'Profit / animal / day',
        creditTitle: 'Farm Credit Score (living collateral)',
        creditSubtitle: 'Scored 300–900 from real daily registers, herd margin, vaccination compliance, and buyer settlements.',
        creditBase: 'Base farm profile',
        creditFactors: {
          consistency: 'Record consistency (14 days)',
          profitMargin: 'Operating profit margin',
          vaccination: 'Vaccination compliance',
          paymentRegularity: 'Buyer payment regularity',
        },
        downloadStatementBtn: 'Download farm statement',
        statementTitle: 'SunBarn Verified Farm Statement',
        weeklyReportBtn: 'Weekly profit report',
      },
      health: {
        heading: 'Herd health & breeding',
        subheading: 'Vaccination due dates, antibiotic milk holds, 30-day breeding calendar, and disease watch.',
        vaccinesTitle: 'Vaccination schedule',
        lastGivenLabel: 'Last given',
        nextDueLabel: 'Next due',
        notLoggedYet: 'Not logged yet',
        markDoneBtn: 'Mark done today',
        markingDone: 'Saving…',
        vaccineMarked: 'Vaccination marked complete today.',
        statusOverdue: 'Overdue',
        statusDueSoon: 'Due soon',
        statusOk: 'OK',
        overdueBy: 'overdue',
        dueIn: 'in',
        holdsTitle: 'Treatments & milk holds',
        noHolds: 'No animals are currently on antibiotic milk withdrawal hold.',
        clearHoldBtn: 'Clear hold',
        breedingCalTitle: 'Next 30 days · Breeding calendar',
        noBreedingEvents: 'No heat, pregnancy check, dry-off, or calving events due in the next 30 days.',
        calKinds: {
          heat: 'Expected heat',
          pregnancy_check: 'Pregnancy check',
          dry_off: 'Dry-off due',
          calving: 'Calving due',
        },
        diseaseWatchTitle: 'Quick disease watch',
        pickAnimalLabel: 'Select animal',
        reportLumpy: 'Report lumpy skin',
        reportMastitis: 'Report mastitis',
        reportFever: 'Report fever',
        diseaseReported: 'Health event logged and alert raised.',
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
      presenter: {
        button: 'Present',
        shortcutHint: 'P',
        title: 'Presenter Mode',
        captionPrefix: 'Scan · PIN',
        captionSuffix: 'tell us what happened on the farm',
        close: 'Close (Esc)',
        litresToday: 'Litres today',
        openAlerts: 'Open alerts',
        solarSavedMonth: 'Rs saved by the sun',
        recordsToday: 'Records today',
        waitingNote: 'Live counters update automatically when the munshi sends an update.',
      },
      pwa: {
        installBtn: 'Install app',
        installIosBtn: 'Add to Home Screen',
        iosTitle: 'Install SunBarn on iPhone / iPad',
        iosSteps: 'Tap Share in Safari, then choose Add to Home Screen so SunBarn opens offline in standalone mode.',
        sectionTitle: 'Offline app install',
        installedNote: 'Running as an installed offline-ready app.',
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
      examplesLabel: 'Try an example',
      examples: [
        'Aaj subah Rani ne 9 litre doodh diya, Badal ne 6. Rani ko bukhar lag raha hai.',
        'Rani ko injection lagaya, 3 din doodh nahi bechna.',
        'Wanda 2 bori aya 4200 ka, chara 10 mann.',
        'Haji Rafiq ko 180 litre doodh diya 205 rupay litre.',
      ],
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
    howItWorks: {
      back: '← Back',
      kicker: 'Engineering & Impact Broadsheet · Okara to Lahore',
      title: 'How SunBarn Works',
      subtitle:
        'From spoken Urdu voice notes in the parlour to deterministic per-animal unit economics, antibiotic milk-hold locks, and 15-minute solar load scheduling.',
      jump: {
        impact: '01. Impact',
        architecture: '02. Pipeline',
        algorithms: '03. Algorithms',
        inclusion: '04. Inclusion',
      },
      impact: {
        index: '01',
        title: 'The Real-World Problem & Quantified Impact',
        lead: 'Manual paper registers and delayed phone calls hide daily per-animal losses, antibiotic spoilage risk, and avoidable WAPDA peak grid charges.',
        colMetric: 'Operational Area',
        colPaper: 'Paper Register & Phone Calls',
        colSunBarn: 'SunBarn',
        rows: [
          {
            metric: 'Daily reconciliation',
            paper: '~2 hrs/day manual tallying & missed calls between Okara and Lahore',
            sunbarn: '15-sec Urdu voice or text log synced straight to the owner ledger',
          },
          {
            metric: 'Spoilage prevention',
            paper: 'Entire 400 L chiller batch at risk if treated cow milk is mixed in',
            sunbarn: 'Automatic antibiotic milk-hold lock isolates treated animals immediately',
          },
          {
            metric: 'WAPDA & outages',
            paper: 'Chillers & chaff cutters run blindly on peak grid or fail mid-outage',
            sunbarn: 'Solar load shifting & pre-cool scheduling recover Rs 15,000–35,000/mo',
          },
          {
            metric: 'Herd unit economics',
            paper: 'Blended herd totals hide feed-losing animals for months',
            sunbarn: 'Live daily Rs/day profit calculation per cow and buffalo',
          },
        ],
      },
      architecture: {
        index: '02',
        title: 'System Architecture & Data Pipeline',
        lead: 'Every munshi utterance traverses five deterministic stages—with zero hardware sensors and instant localStorage outbox resilience when rural 3G drops.',
        diagramAriaLabel:
          'Five-stage SunBarn data pipeline from Urdu voice input to real-time owner profit and solar schedule',
        stages: [
          {
            step: '01',
            title: 'Urdu Voice / Text',
            detail: 'Web Speech API + Eastern digit cleanup on any phone',
          },
          {
            step: '02',
            title: 'Schema Extraction',
            detail: 'Structured AI parse with deterministic on-device regex fallback',
          },
          {
            step: '03',
            title: 'Atomic Ledger & Locks',
            detail: 'DB triggers generate alerts & set milk_hold_until dates',
          },
          {
            step: '04',
            title: 'Offline Outbox Queue',
            detail: 'localStorage queue retries automatically when 3G returns',
          },
          {
            step: '05',
            title: 'Owner Profit & Solar',
            detail: 'Live PKR unit economics & 96-slot solar schedule view',
          },
        ],
      },
      algorithms: {
        index: '03',
        title: 'Algorithms Under the Hood',
        lead: 'All financial and energy calculations execute in pure TypeScript modules (calc.ts and energy.ts) with zero opaque magic.',
        unitTitle: 'Per-Animal Unit Economics & Milk-Hold Mask',
        unitFormula:
          'Profit_i = (Litres_i × Price × HoldMask_i) − (TotalFeed7d / (MilkingCount × 7))',
        unitNote:
          'HoldMask_i evaluates to 0 whenever animals.milk_hold_until >= today, immediately accounting for discarded milk revenue during antibiotic withdrawal periods.',
        solarTitle: 'Solar Farm Day: 15-Minute Greedy Peak-Shaving Scheduler',
        solarFormula: 'P_solar(t) = P_kw × max(0, sin(π × (t − 6) / 12))  for t ∈ [6, 18]',
        solarSteps: [
          'Discretizes the 24-hour farm day into 96 steps of 0.25 hours (15 minutes) and models clear-sky photovoltaic output with the half-sine curve above.',
          'Sorts flexible machines (pumps, chaff cutters, chillers) by descending kW demand and places each load across feasible slots to minimize grid draw max(0, P_load − P_solar) while strictly avoiding load-shedding outage intervals.',
          'Automatically injects a 1-hour 3.0 kW chiller pre-cool block immediately prior to scheduled load-shedding windows so evening milk stays cold without diesel backup.',
        ],
      },
      inclusion: {
        index: '04',
        title: 'Accessibility & Inclusion by Design',
        lead: 'Engineered for shared entry-level Android handsets in noisy sheds and bilingual farm owners reviewing books at night.',
        items: [
          {
            label: '360px Mobile-First Layout',
            detail: 'Single-column munshi flow with >= 44px thumb tap targets and zero horizontal scroll at 360px.',
          },
          {
            label: 'English & Urdu RTL Nastaliq',
            detail: 'Instant language toggle flips document direction to RTL with Noto Nastaliq Urdu at 2.1 line height.',
          },
          {
            label: 'Eastern-to-Western Digit Normalization',
            detail: 'Automatically converts Eastern Arabic/Urdu numerals (۰-۹) into standard 0-9 Western digits during parsing and display.',
          },
          {
            label: 'Offline-First Outbox Resilience',
            detail: 'Rural 3G dropouts queue records safely in localStorage and flush silently when connectivity resumes.',
          },
          {
            label: 'WCAG AA Contrast & Reduced Motion',
            detail: 'High-contrast ink on warm paper, visible keyboard focus rings across day and night modes, and prefers-reduced-motion compliance.',
          },
        ],
      },
    },
  },
  ur: {
    brand: 'سن بارن',
    tagline: 'منشی بولتا ہے۔ مالک پیسہ دیکھتا ہے۔ فارم دھوپ پر چلتا ہے۔',
    nav: {
      story: 'فارم کا ایک دن',
      howItWorks: 'طریقہ کار',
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
        'بغیر کسی نئے آلات یا عملے کی تربیت کے۔ آپ کا منشی واٹس ایپ کی طرح اردو میں بول کر بات بھیجتا ہے—اور آپ روزانہ منافع، دودھ کی حفاظت اور سولر بچت روپوں میں دیکھتے ہیں۔',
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
      heroActions: {
        enterDemo: 'ڈیمو فارم دیکھیں',
        openMunshiApp: 'منشی ایپ کھولیں',
        seeSolarDay: 'سولر دن دیکھیں',
      },
      judgeSummary: {
        kicker: 'ایک نظر میں',
        whoPaysLabel: 'کون ادائیگی کرتا ہے',
        whoPaysValue: '20 سے 150 جانوروں والے ڈیری فارم مالکان۔',
        whatHurtsLabel: 'اصل مسئلہ کیا ہے',
        whatHurtsValue: 'دودھ، پیسہ اور بجلی روزانہ چھپے ہوئے ضائع ہوتے ہیں۔',
        whyPayLabel: 'کیوں خریدیں',
        whyPayValue: 'دودھ کا ایک بچایا گیا بیچ یا ایک نقصان والا جانور مہینوں کی فیس نکال دیتا ہے۔',
        whyBetterLabel: 'یہ بہتر کیوں ہے',
        whyBetterValue: 'کوئی اضافی مشینری یا فارم نہیں: منشی اردو میں بولتا ہے، فارم دھوپ پر چلتا ہے، اور آف لائن بھی چلتا ہے۔',
      },
      businessCase: {
        kicker: 'فارم کا حساب · خود اپنا خرچ نکالنے والا نظام',
        heading: 'فارم بچت کا خود حساب لگائیں',
        subtitle:
          'بغیر کسی سینسر کے دودھ کی خرابی، خسارے والے جانوروں اور دوپہر کی مہنگی بجلی کا نقصان روکیں۔',
        sliderLabel: 'فارم پر دودھ دینے والے جانور',
        animalsUnit: 'جانور',
        lossStoppedLabel: 'ماہانہ متوقع بچت (نقصان کی روک تھام)',
        subscriptionLabel: 'سن بارن ماہانہ فیس',
        netGainLabel: 'خالص ماہانہ اضافی منافع',
        paybackSuffix: 'منافع · خرچ وصولی صرف',
        daysUnit: 'دن میں',
        freePlanLabel: 'مفت پلان',
        farmPlanLabel: 'فارم پلان',
        enterprisePlanLabel: 'انٹرپرائز پلان',
        perMonth: '/ماہ',
        scaleKicker: 'فارم کے فوائد',
        scaleCols: {
          wedgeTitle: 'بغیر کسی ہارڈویئر کے شروعات',
          wedgeBody: 'کسی بھی سادہ اینڈرائیڈ فون پر اردو آواز اور واٹس ایپ کے ذریعے چلتا ہے—کوئی سینسر یا اضافی سرمایہ نہیں۔',
          roiTitle: 'فارم منافع کی حفاظت',
          roiBody: '40 جانوروں والا عام فارم دودھ کی بچت، فی جانور حساب اور سولر ٹائمنگ سے ماہانہ ہزاروں روپے بچاتا ہے۔',
          expansionTitle: 'زندہ فارم کھاتہ',
          expansionBody: 'روزانہ تصدیق شدہ دودھ اور چارے کا کھاتہ باڑے کو منظم اور بینک کے لیے تیار رکھتا ہے۔',
        },
      },
    },
    meta: {
      landing: 'سن بارن — ڈیری فارم منافع اور سولر آپریشنز',
      howItWorks: 'طریقہ کار · سن بارن',
      login: 'سائن ان · سن بارن',
      signup: 'مفت شروع کریں · سن بارن',
      munshi: 'منشی · سن بارن',
      today: 'آج · سن بارن',
      herd: 'ریوڑ · سن بارن',
      money: 'دودھ اور پیسہ · سن بارن',
      sun: 'سولر · سن بارن',
      health: 'صحت · سن بارن',
      animal: 'جانور · سن بارن',
      settings: 'ترتیبات · سن بارن',
      billing: 'بلنگ · سن بارن',
    },
    errorBoundary: {
      tag: 'رجسٹر بحالی',
      title: 'اس صفحے پر غیر متوقع رکاوٹ آ گئی۔',
      body: 'آپ کا فارم ریکارڈ اس ڈیوائس پر محفوظ ہے۔ صفحہ دوبارہ چلائیں یا آف لائن ڈیمو فارم کھولیں۔',
      tryAgain: 'دوبارہ کوشش کریں',
      openDemo: 'ڈیمو ڈیٹا کھولیں',
    },
    backendNotice: {
      title: 'ڈیمو ماحول آف لائن ہے · کنکشن چیک کریں',
      body: 'اس پری ویو میں ابھی لائیو کلاؤڈ مطابقت پذیری فعال نہیں ہے۔',
      hint: 'انٹرنیٹ کنکشن چیک کریں یا اس ڈیوائس پر فوری ڈیمو فارم کھولیں۔',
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
      live: 'Live · Synced',
      demo: 'Demo data · works offline',
      offlineCached: 'Offline · showing saved data',
      offlineWaitingPrefix: 'Offline ·',
      offlineWaitingSuffix: 'waiting to sync',
      synced: 'Synced ✓',
      explainLive: 'لائیو فارم رجسٹر سے منسلک ہے اور تازہ تبدیلیاں فوراً آتی ہیں۔',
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
        today: '05:00 آج',
        herd: '06:00 ریوڑ',
        money: '10:00 دودھ و حساب',
        sun: '12:00 دھوپ',
        health: '17:00 صحت',
        settings: 'ترتیبات',
        alerts: 'الرٹس',
      },
      metrics: {
        litresToday: 'آج کا دودھ',
        sellableRevenue: 'آج کی قابلِ فروخت آمدن',
        openAlerts: 'کھلے الرٹس',
        solarSavedMonth: 'ماہانہ سولر بچت',
      },
      ai: {
        sourceGemini: 'Gemini',
        sourceDevice: 'On-device',
        adviceBtn: 'AI مشورہ',
        reviewBtn: 'AI جائزہ',
        buyerAdviceBtn: 'خریدار مشورہ',
        solarExplainBtn: 'پلان کی وضاحت',
        sendToMunshi: 'منشی کو واٹس ایپ بھیجیں',
        refresh: 'تازہ کریں',
        loading: 'تیار ہو رہا ہے…',
      },
      todaySun: {
        title: '12:00 · دھوپ کے نیچے آج کا دن',
        nextOutagePrefix: 'اگلی لوڈشیڈنگ',
        noOutageLeft: 'آج کوئی لوڈشیڈنگ درج نہیں',
        openCommandCenter: 'سولر کمانڈ سینٹر کھولیں',
        solarNowLabel: 'اس وقت سولر',
      },
      leak: {
        bannerPrefix: 'اس ہفتے سن بارن نے',
        bannerSuffix: 'کا نقصان پکڑا',
        electricityJoin: '… اور ماہانہ',
        electricitySuffix: 'گرڈ بجلی و ڈیزل کے جو بچ سکتے ہیں',
        electricityOnlyPrefix: 'اس ہفتے سن بارن نے ماہانہ',
        electricityOnlySuffix: 'کی بجلی اور ڈیزل بچت پکڑی جو دھوپ ادا کر سکتی ہے۔',
        noneFound: 'اس ہفتے کوئی جانور روزانہ چارے سے کم کمائی نہیں کر رہا۔',
        viewBreakdown: 'خسارے والے جانور دیکھیں',
        hideBreakdown: 'تفصیل بند کریں',
        perDay: '/دن',
        perWeek: '/ہفتہ',
        perMonth: '/ماہ',
        solarLineTitle: 'گرڈ بل بچت (سولر دن)',
        dieselLineTitle: 'قابلِ بچت جنریٹر ڈیزل',
        middlemanLineTitle: 'مڈل مین ریٹ کا فرق',
        openSunTab: 'سولر دن کھولیں',
        openMoneyTab: 'دودھ و حساب کھولیں',
        avgLitres: '7 دن اوسط',
        feedCost: 'چارہ حصہ',
        noLosingAnimals: 'اس وقت ہر دودھ والا جانور اپنا چارہ نکال رہا ہے۔',
        paybackNote: '',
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
        searchPlaceholder: 'نام یا ٹیگ تلاش کریں…',
        addAnimalToggle: 'جانور شامل کریں',
        addAnimalHeading: 'ریوڑ میں نیا جانور شامل کریں',
        lactationLabel: 'بیانت',
        lastCalvingLabel: 'آخری بیاہٹ',
        addSaveBtn: 'جانور محفوظ کریں',
        filters: {
          all: 'سب',
          milking: 'دودھ والی',
          pregnant: 'حاملہ',
          inseminated: 'ٹیکہ لگی',
          dry: 'خشک',
          sick: 'بیمار',
          hold: 'دودھ روک',
          losing: 'خسارے میں',
        },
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
        stages: {
          milking: 'دودھ والی',
          pregnant: 'حاملہ',
          inseminated: 'ٹیکہ لگی',
          dry: 'خشک',
        },
        holdUntil: 'دودھ روک تا',
        empty:
          'ابھی اس ریوڑ میں کوئی جانور درج نہیں ہے۔ فی جانور منافع دیکھنے کے لیے اوپر پہلا جانور شامل کریں۔',
        emptyFiltered: 'اس فلٹر کے مطابق کوئی جانور نہیں ملا۔',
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
        timelineHeading: 'صحت، نسل اور دودھ کا کھاتہ',
        noRecords:
          'اس جانور کا ابھی کوئی ریکارڈ نہیں ملا۔ آج کے صفحے یا منشی رجسٹر سے دودھ یا علاج درج کریں۔',
        notFound: 'یہ جانور اس فارم رجسٹر میں موجود نہیں ہے۔',
        milkChartTitle: '14 دن صبح بمقابلہ شام دودھ (لیٹر)',
        morningLegend: 'صبح',
        eveningLegend: 'شام',
        breedingTitle: 'نسل اور بیاہٹ کا چکر',
        stageLabel: 'مرحلہ',
        lactationLabel: 'بیانت',
        lastCalvingLabel: 'آخری بیاہٹ',
        heatExpectedLabel: 'اگلی متوقع ہیٹ',
        pregCheckDueLabel: 'حمل کا معائنہ',
        dueDateLabel: 'بیاہٹ کی متوقع تاریخ',
        dryOffDateLabel: 'خشک کرنے کی تاریخ',
        inDaysPrefix: 'بعد',
        daysAgoSuffix: 'دن پہلے',
        todayWord: 'آج',
        logHeatBtn: 'ہیٹ درج کریں',
        logInsemBtn: 'ٹیکہ درج کریں',
        confirmPregBtn: 'حمل کی تصدیق',
        logCalvingBtn: 'بیاہٹ درج کریں',
        breedingSaved: 'نسل کا ریکارڈ محفوظ ہو گیا۔',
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
        dataSourceLive: 'Live · Cloud Sync',
        dataSourceDemo: 'Demo · on this device',
        switchToDemo: 'ڈیمو موڈ پر جائیں',
        switchToLive: 'لائیو موڈ پر جائیں',
        switchingSource: 'تبدیل ہو رہا ہے…',
        resetDemoBtn: 'ڈیمو ڈیٹا ری سیٹ کریں',
        resetDemoDone: 'ڈیمو ڈیٹا بلال ڈیری فارم کی اصل حالت پر بحال ہو گیا۔',
        liveSwitchNeedsLogin: 'لائیو فارم دیکھنے کے لیے اپنے مالک اکاؤنٹ سے سائن ان کریں۔',
        liveSwitchOffline: 'اس وقت لائیو کنکشن دستیاب نہیں ہے۔ آن لائن ہونے تک ڈیمو موڈ استعمال کریں۔',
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
        noLoads: 'سولر دن دیکھنے کے لیے نیچے چلر، ٹیوب ویل یا ٹوکہ مشین شامل کریں۔',
        beforeLabel: 'پہلے',
        afterLabel: 'بعد میں',
        peakLabel: 'زیادہ سے زیادہ',
        lockedTitle: 'سولر فارم ڈے فارم پلان میں شامل ہے',
        lockedBody: 'پمپ اور چلر کو سولر دھوپ اور لوڈشیڈنگ کے مطابق چلانے کے لیے مفت پلان سے فارم پلان (Rs 4,999 / ماہ) پر جائیں۔',
        upgradeBtn: 'فارم پلان پر جائیں',
        weatherLabel: 'موسم کی حالت',
        weathers: {
          sunny: 'تیز دھوپ (×1.0)',
          hazy: 'دھند / سموگ (×0.7)',
          cloudy: 'بادل / برسات (×0.4)',
        },
        batteryLabel: 'بیٹری بیک اپ',
        batteryRunsOut: 'ختم ہونے کا وقت:',
        batteryLasts: 'لوڈشیڈنگ مکمل سنبھالتی ہے',
        batteryPeak: 'زیادہ سے زیادہ چارج',
        editControlsToggle: 'لوڈشیڈنگ و مشینیں بدلیں',
        hideControlsToggle: 'ترمیم بند کریں',
        sendPlanBtn: 'منشی کو شیڈول بھیجیں',
        metrics: {
          solarTodayKwh: 'آج کی سولر بجلی',
          gridUnitsDay: 'گرڈ یونٹ بچت / دن',
          rsSavedDay: 'گرڈ بل بچت / دن',
          rsSavedMonth: 'گرڈ بل بچت / ماہ',
          litresProtected: 'خراب ہونے سے بچایا دودھ',
          costPerLitre: 'بجلی خرچ / لیٹر',
          dieselAvoidedMonth: 'ماہانہ ڈیزل بچت',
          genHoursAvoided: 'جنریٹر گھنٹے بچت',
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
      money: {
        heading: 'دودھ اور پیسے کا کھاتہ',
        subheading: 'روزانہ دوہائی شیٹ، گاہک بقایا، مڈل مین فرق، ماہانہ منافع اور فارم کریڈٹ سکور۔',
        milkSheetTitle: 'آج کی دوہائی شیٹ',
        milkSheetHint: 'لیٹر درج کرنے کے لیے کسی بھی خانے پر دبائیں۔ آج کا کل دودھ فوراً اپڈیٹ ہوگا۔',
        yesterdayLabel: 'کل',
        totalLabel: 'کل',
        tapToLog: 'درج کریں',
        buyersTitle: 'دودھ خریدار کھاتہ',
        colBuyer: 'خریدار',
        colLitresWeek: 'لیٹر (7 دن)',
        colRate: 'ریٹ',
        colBilled: 'کل بل',
        colPaid: 'وصول',
        colOwed: 'بقایا',
        recordSaleBtn: 'فروخت درج کریں',
        recordPaymentBtn: 'وصولی درج کریں',
        editBuyersBtn: 'خریدار بدلیں',
        saveBuyersBtn: 'خریدار محفوظ کریں',
        saleLitresLabel: 'فروخت لیٹر',
        saleRateLabel: 'ریٹ (روپے / لیٹر)',
        buyerSelectLabel: 'خریدار',
        paymentAmountLabel: 'موصول رقم (روپے)',
        buyerTermsLabel: 'شرائط',
        saleSaved: 'دودھ کی فروخت کھاتے میں درج ہو گئی۔',
        paymentSaved: 'وصولی محفوظ ہو گئی۔',
        buyersSaved: 'خریداروں کے ریٹ اپڈیٹ ہو گئے۔',
        middlemanTitle: 'مڈل مین ریٹ کا فرق',
        middlemanLeftPrefix: 'ماہانہ کم مل رہے ہیں بمقابلہ',
        middlemanLeftSuffix: 'کا ریٹ',
        middlemanBestNote: 'آپ پہلے ہی سب سے بہتر ریٹ پر دودھ بیچ رہے ہیں۔',
        pnlTitle: 'اس ماہ کا نفع و نقصان',
        pnlRevenue: 'دودھ کی آمدن',
        pnlFeed: 'ونڈا و چارہ',
        pnlExpenses: 'ڈاکٹر و دیگر اخراجات',
        pnlGridEnergy: 'گرڈ بجلی (سولر پلان)',
        pnlNetProfit: 'خالص منافع',
        pnlCostPerLitre: 'فی لیٹر لاگت',
        pnlProfitPerAnimalDay: 'منافع / جانور / دن',
        creditTitle: 'فارم کریڈٹ سکور (زندہ ضمانت)',
        creditSubtitle: 'روزانہ اندراجات، منافع، ٹیکہ کاری اور گاہکوں سے وصولی کی بنیاد پر 300–900 سکور۔',
        creditBase: 'بنیادی فارم ریکارڈ',
        creditFactors: {
          consistency: 'روزانہ ریکارڈ کی پابندی (14 دن)',
          profitMargin: 'فارم منافع کا تناسب',
          vaccination: 'ٹیکہ کاری کی بروقت تکمیل',
          paymentRegularity: 'خریداروں سے بروقت وصولی',
        },
        downloadStatementBtn: 'فارم اسٹیٹمنٹ ڈاؤن لوڈ کریں',
        statementTitle: 'سن بارن تصدیق شدہ فارم اسٹیٹمنٹ',
        weeklyReportBtn: 'ہفتہ وار منافع رپورٹ',
      },
      health: {
        heading: 'ریوڑ کی صحت اور نسل',
        subheading: 'ٹیکہ کاری شیڈول، دودھ روک والے جانور، 30 دن کا نسل کیلنڈر اور بیماری کی اطلاع۔',
        vaccinesTitle: 'ٹیکہ کاری شیڈول',
        lastGivenLabel: 'آخری بار لگا',
        nextDueLabel: 'اگلا وقت',
        notLoggedYet: 'ابھی درج نہیں',
        markDoneBtn: 'آج مکمل نشان لگائیں',
        markingDone: 'محفوظ ہو رہا ہے…',
        vaccineMarked: 'آج کا ٹیکہ ریکارڈ ہو گیا۔',
        statusOverdue: 'مدت گزر گئی',
        statusDueSoon: 'جلد وقت ہے',
        statusOk: 'ٹھیک ہے',
        overdueBy: 'تاخیر',
        dueIn: 'باقی',
        holdsTitle: 'علاج اور دودھ روک',
        noHolds: 'اس وقت کسی جانور کا دودھ اینٹی بائیوٹک روک پر نہیں ہے۔',
        clearHoldBtn: 'روک ختم کریں',
        breedingCalTitle: 'اگلے 30 دن · نسل کیلنڈر',
        noBreedingEvents: 'اگلے 30 دنوں میں کوئی ہیٹ، حمل چیک یا بیاہٹ متوقع نہیں۔',
        calKinds: {
          heat: 'متوقع ہیٹ',
          pregnancy_check: 'حمل کا معائنہ',
          dry_off: 'خشک کرنے کا وقت',
          calving: 'بیاہٹ متوقع',
        },
        diseaseWatchTitle: 'فوری بیماری رپورٹ',
        pickAnimalLabel: 'جانور منتخب کریں',
        reportLumpy: 'لمپی اسکن رپورٹ کریں',
        reportMastitis: 'تھن کی سوزش رپورٹ کریں',
        reportFever: 'بخار رپورٹ کریں',
        diseaseReported: 'بیماری درج ہو گئی اور الرٹ بن گیا۔',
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
      presenter: {
        button: 'پیشکش',
        shortcutHint: 'P',
        title: 'پریزنٹر موڈ',
        captionPrefix: 'اسکین · پن',
        captionSuffix: 'بتائیں آج فارم پر کیا ہوا',
        close: 'بند کریں (Esc)',
        litresToday: 'آج کا دودھ (لیٹر)',
        openAlerts: 'کھلے الرٹس',
        solarSavedMonth: 'سولر سے ماہانہ بچت',
        recordsToday: 'آج کے اندراجات',
        waitingNote: 'منشی کے اندراج بھیجتے ہی یہ اعداد و شمار خودکار اپڈیٹ ہو جائیں گے۔',
      },
      pwa: {
        installBtn: 'ایپ انسٹال کریں',
        installIosBtn: 'ہوم اسکرین پر شامل کریں',
        iosTitle: 'آئی فون / آئی پیڈ پر انسٹال کریں',
        iosSteps: 'سفاری میں شیئر بٹن دبائیں اور ہوم اسکرین پر شامل کریں منتخب کریں تاکہ سن بارن آف لائن بھی کھلے۔',
        sectionTitle: 'آف لائن ایپ انسٹال',
        installedNote: 'آف لائن ایپ موڈ میں فعال ہے۔',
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
      examplesLabel: 'مثال آزمائیں',
      examples: [
        'Aaj subah Rani ne 9 litre doodh diya, Badal ne 6. Rani ko bukhar lag raha hai.',
        'Rani ko injection lagaya, 3 din doodh nahi bechna.',
        'Wanda 2 bori aya 4200 ka, chara 10 mann.',
        'Haji Rafiq ko 180 litre doodh diya 205 rupay litre.',
      ],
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
    howItWorks: {
      back: '← واپس',
      kicker: 'سسٹم آرکیٹیکچر اور عملی اثر · اوکاڑہ تا لاہور',
      title: 'سن بارن کیسے کام کرتا ہے',
      subtitle:
        'باڑے میں بولی گئی اردو آواز سے لے کر فی جانور یومیہ منافع، اینٹی بائیوٹک دودھ کی حفاظت، اور 15 منٹ کے سولر شیڈول تک مکمل نظام۔',
      jump: {
        impact: '01. عملی اثر',
        architecture: '02. پائپ لائن',
        algorithms: '03. الگورتھم',
        inclusion: '04. رسائی',
      },
      impact: {
        index: '01',
        title: 'حقیقی مسئلہ اور عملی اثر',
        lead: 'کاغذ کے رجسٹر اور فون کالز روزانہ نقصان، دودھ خراب ہونے کے خطرے، اور واپڈا کے مہنگے نرخوں کو چھپا دیتے ہیں۔',
        colMetric: 'عملی پہلو',
        colPaper: 'کاغذ کا رجسٹر اور فون کالز',
        colSunBarn: 'سن بارن',
        rows: [
          {
            metric: 'روزانہ حساب کتاب',
            paper: 'اوکاڑہ اور لاہور کے درمیان روزانہ تقریباً 2 گھنٹے کا حساب اور مس کالز',
            sunbarn: '15 سیکنڈ کا اردو صوتی یا تحریری اندراج براہ راست مالک کے کھاتے میں',
          },
          {
            metric: 'دودھ ضائع ہونے سے بچاؤ',
            paper: 'علاج والی گائے یا بھینس کا دودھ ملنے سے پورا 400 لیٹر چلر خراب ہونے کا خطرہ',
            sunbarn: 'علاج کے ساتھ ہی خودکار دودھ روک لاک تاکہ خراب دودھ الگ رہے',
          },
          {
            metric: 'واپڈا اور لوڈشیڈنگ',
            paper: 'چلر اور ٹوکہ مہنگے پیک آورز میں چلنا یا بجلی بند ہونے سے دودھ خراب ہونا',
            sunbarn: 'سولر شیڈولنگ اور پری کولنگ سے ماہانہ Rs 15,000 تا 35,000 کی بچت',
          },
          {
            metric: 'فی جانور منافع',
            paper: 'مجموعی اوسط میں نقصان دینے والے جانور مہینوں تک چھپے رہتے ہیں',
            sunbarn: 'ہر گائے اور بھینس کا روزانہ خالص منافع یا نقصان روپے میں',
          },
        ],
      },
      architecture: {
        index: '02',
        title: 'سسٹم آرکیٹیکچر اور ڈیٹا پائپ لائن',
        lead: 'منشی کا ہر پیغام پانچ مراحل سے گزرتا ہے—بغیر کسی مہنگے سینسر کے اور دیہی 3G بند ہونے پر آف لائن بیک اپ کے ساتھ۔',
        diagramAriaLabel:
          'سن بارن کی پانچ مراحل پر مشتمل ڈیٹا پائپ لائن: اردو آواز سے مالک کے منافع اور سولر شیڈول تک',
        stages: [
          {
            step: '01',
            title: 'اردو آواز / تحریر',
            detail: 'سادہ اینڈرائیڈ فون پر بول کر یا لکھ کر اندراج',
          },
          {
            step: '02',
            title: 'اسکیما تجزیہ',
            detail: 'اے آئی تجزیہ اور فون پر آف لائن اصولی بیک اپ',
          },
          {
            step: '03',
            title: 'ایٹامک کھاتہ اور لاک',
            detail: 'ڈیٹا بیس ٹریگر سے الرٹ اور دودھ روک کی تاریخ',
          },
          {
            step: '04',
            title: 'آف لائن آؤٹ باکس',
            detail: 'انٹرنیٹ بند ہونے پر لوکل محفوظ قطار اور خودکار سنک',
          },
          {
            step: '05',
            title: 'منافع اور سولر ویو',
            detail: 'مالک کے لیے براہ راست روپے کا کھاتہ اور سولر پلان',
          },
        ],
      },
      algorithms: {
        index: '03',
        title: 'بنیادی الگورتھمز اور ریاضی',
        lead: 'تمام مالی اور توانائی کے حساب خالص ٹائپ اسکرپٹ ماڈیولز (calc.ts اور energy.ts) میں واضح اصولوں کے تحت چلتے ہیں۔',
        unitTitle: 'فی جانور منافع اور دودھ روک ماسک',
        unitFormula:
          'Profit_i = (Litres_i × Price × HoldMask_i) − (TotalFeed7d / (MilkingCount × 7))',
        unitNote:
          'جب animals.milk_hold_until آج کی تاریخ یا اس کے بعد کی ہو تو HoldMask_i صفر ہو جاتا ہے، تاکہ روکے گئے دودھ کی آمدنی فوری طور پر منفی یا صفر شمار ہو۔',
        solarTitle: 'سولر فارم ڈے: 15 منٹ کا پیک شیونگ شیڈیولر',
        solarFormula: 'P_solar(t) = P_kw × max(0, sin(π × (t − 6) / 12))  for t ∈ [6, 18]',
        solarSteps: [
          'پوری دن رات کو 15 منٹ (0.25 گھنٹے) کے 96 حصوں میں تقسیم کر کے سورج کی پیداوار کا سائن کرو ماڈل بنایا جاتا ہے۔',
          'زیادہ واٹ والی مشینوں کو ترتیب سے ایسے اوقات میں رکھا جاتا ہے جہاں گرڈ کا استعمال max(0, P_load − P_solar) کم سے کم ہو اور لوڈشیڈنگ کے اوقات سے بچا جا سکے۔',
          'لوڈشیڈنگ شروع ہونے سے فوراً پہلے 1 گھنٹے کا 3.0 kW چلر پری کولنگ بلاک خودکار طور پر شامل کیا جاتا ہے تاکہ شام کا دودھ ٹھنڈا رہے۔',
        ],
      },
      inclusion: {
        index: '04',
        title: 'رسائی اور شمولیت کی خصوصیات',
        lead: 'باڑے کے شور میں استعمال ہونے والے سادہ اینڈرائیڈ فونز اور دو لسانی مالکان کی آسانی کے لیے ڈیزائن کیا گیا۔',
        items: [
          {
            label: '360px موبائل فرسٹ لے آؤٹ',
            detail: 'ایک کالم پر مشتمل منشی اسکرین، 44px یا اس سے بڑے بٹن اور بغیر کسی افقی اسکرول کے۔',
          },
          {
            label: 'انگریزی اور اردو نستعلیق (RTL)',
            detail: 'ایک بٹن سے پورا صفحہ دائیں سے بائیں (RTL) اور خوبصورت اردو نستعلیق رسم الخط میں منتقل ہوتا ہے۔',
          },
          {
            label: 'ہندوستانی/اردو سے مغربی ہندسوں کی تبدیلی (۰-۹ → 0-9)',
            detail: 'تحریر اور آواز میں آنے والے اردو ہندسے خودکار طور پر واضح مغربی اعداد 0-9 میں تبدیل ہوتے ہیں۔',
          },
          {
            label: 'آف لائن آؤٹ باکس تحفظ',
            detail: 'دیہی علاقوں میں انٹرنیٹ منقطع ہونے پر اندراجات محفوظ رہتے ہیں اور سگنل آتے ہی اپ لوڈ ہو جاتے ہیں۔',
          },
          {
            label: 'WCAG AA کنٹراسٹ اور کم حرکت کا احترام',
            detail: 'دن اور رات کے رنگوں میں واضح تحریر، کی بورڈ فوکس، اور prefers-reduced-motion کی مکمل پابندی۔',
          },
        ],
      },
    },
  },
};
