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
    demoNote: string;
    noAccount: string;
    haveAccount: string;
    goSignup: string;
    goLogin: string;
    districtPresets: string;
    errors: {
      invalidCredentials: string;
      requiredFields: string;
      generic: string;
    };
  };
  app: {
    tabs: {
      today: string;
      alerts: string;
      herd: string;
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
      noneFound: string;
      viewBreakdown: string;
      hideBreakdown: string;
      perDay: string;
      perWeek: string;
      avgLitres: string;
      feedCost: string;
      noLosingAnimals: string;
    };
    alerts: {
      heading: string;
      empty: string;
      markResolved: string;
      resolving: string;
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
    };
    loading: string;
    noFarmTitle: string;
    noFarmBody: string;
    retry: string;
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
      demoNote: 'Opens Bilal’s 18-animal Okara demo farm (demo@sunbarn.pk).',
      noAccount: 'New to SunBarn?',
      haveAccount: 'Already have a farm account?',
      goSignup: 'Start free',
      goLogin: 'Sign in',
      districtPresets: 'Quick select:',
      errors: {
        invalidCredentials: 'That email or password did not match.',
        requiredFields: 'Please complete all farm details before continuing.',
        generic: 'Something went wrong while connecting. Please try again.',
      },
    },
    app: {
      tabs: {
        today: 'Today',
        alerts: 'Alerts',
        herd: 'Herd',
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
        noneFound: 'This week no animals are losing money against daily feed cost.',
        viewBreakdown: 'View losing animals',
        hideBreakdown: 'Hide breakdown',
        perDay: '/day',
        perWeek: '/week',
        avgLitres: '7d avg',
        feedCost: 'Feed share',
        noLosingAnimals: 'Every milking animal is currently covering feed costs.',
      },
      alerts: {
        heading: 'Open alerts',
        empty: 'All alerts resolved. The shed ledger is clear.',
        markResolved: 'Mark resolved',
        resolving: 'Resolving…',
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
        empty: 'No animals registered yet. Add your first cow or buffalo in Settings.',
        viewAll: 'Open full herd register',
        snapshotHeading: 'Herd snapshot',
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
        noRecords: 'No records logged for this animal in the last 8 days.',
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
      },
      loading: 'Opening today’s farm register…',
      noFarmTitle: 'No farm connected to this account',
      noFarmBody: 'Create your farm register to track daily milk, feed cost, and alerts.',
      retry: 'Try again',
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
    },
    landing: {
      kicker: 'اوکاڑہ · ساہیوال · پتوکی · لاہور',
      headline: 'فارم کا ایک دن، لیٹر اور روپے میں۔',
      subhead:
        'بلال کے پاس اوکاڑہ کے قریب ۴۰ جانور ہیں اور وہ لاہور میں رہتے ہیں۔ منشی کاغذ کے رجسٹر پر حساب رکھتا ہے۔ فجر سے رات تک یہی ہوتا ہے۔',
      scrollPrompt: 'دن کے ساتھ نیچے سکرول کریں',
      chapters: {
        c05: {
          time: '05:00',
          period: 'فجر · اوکاڑہ باڑہ',
          title: 'منشی دودھ دوہنا شروع کرتا ہے۔ بلال لاہور میں سو رہے ہیں۔',
          body: 'شہر جاگنے سے پہلے چالیس گائیں اور بھینسیں دوہی جا چکی ہوتی ہیں۔ ہر لیٹر کاپی میں لکھا جاتا ہے اور مالک کو گھنٹوں بعد فون پر خبر ملتی ہے۔',
          registerHeader: 'رجسٹر · صبح کی شفٹ',
          registerLine1: 'نوری (نیلی راوی) — 11.5 L',
          registerLine2: 'چاندنی (ساہیوال) — 9.0 L',
          missedCalls: '6 مسڈ کالز',
        },
        c10: {
          time: '10:00',
          period: 'صبح دس بجے · چارہ گاہ',
          title: 'چارے کا بل آ گیا۔ کون سا جانور اپنا خرچ نکالتا ہے؟',
          body: 'ونڈا اور سبز چارہ ایک ساتھ تولا جاتا ہے۔ فی جانور حساب نہ ہو تو کم دودھ دینے والے جانور اچھے جانوروں کا منافع کھا جاتے ہیں۔',
          rowLabel: 'ہیرا · ٹیگ #04 · ساہیوال گائے',
          rowDelta: '−Rs 160 روزانہ',
          rowNote: '3.2 لیٹر دودھ بمقابلہ 736 روپے روزانہ چارہ',
        },
        c13: {
          time: '13:00',
          period: 'دوپہر · سولر اور گرڈ',
          title: 'لوڈشیڈنگ۔ ۴۰۰ لیٹر دودھ گرم چلر میں پڑا ہے۔',
          body: 'عین دوپہر کو ۲۵ کلوواٹ سولر اوپر چمک رہا ہے اور واپڈا بند ہے۔ چلر گرم ہو رہا ہے اور ٹوکہ مشین بھی اسی وقت مانگتی ہے۔',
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
          treatmentNote: 'اینٹی بائیوٹک · ۴۸ گھنٹے روک',
          holdStamp: 'بدھ تک دودھ روک پر',
        },
        c21: {
          time: '21:00',
          period: 'رات · لاہور دفتر',
          title: 'بلال دس فون کالز کے بجائے ایک مختصر پیغام پڑھتے ہیں۔',
          body: 'سونے سے پہلے پورا دن صاف نظر آتا ہے: فروخت کے قابل دودھ، روکے گئے جانور، اور باڑے میں کہاں پیسہ ضائع ہو رہا ہے۔',
          briefTitle: 'شام کا فارم رجسٹر خلاصہ',
          briefLine1: 'آج: 382 L قابلِ فروخت (Rs 68,760)۔ رانی بدھ تک روک پر۔',
          briefLine2: 'ہفتہ وار نقصان: ہیرا اور بھولی روزانہ 290 روپے خسارے میں۔',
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
      signupSubtitle: 'دو منٹ میں باڑے کا حساب شروع کریں۔ شروعات مفت ہے۔',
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
      demoNote: 'اوکاڑہ کے ۱۸ جانوروں والا بلال کا ڈیمو فارم کھولتا ہے۔',
      noAccount: 'سن بارن پر نئے ہیں؟',
      haveAccount: 'پہلے سے فارم اکاؤنٹ موجود ہے؟',
      goSignup: 'مفت شروع کریں',
      goLogin: 'سائن ان',
      districtPresets: 'فوری انتخاب:',
      errors: {
        invalidCredentials: 'ای میل یا پاس ورڈ درست نہیں ہے۔',
        requiredFields: 'آگے بڑھنے سے پہلے فارم کی تمام معلومات درج کریں۔',
        generic: 'رابطے میں مسئلہ آیا۔ براہ کرم دوبارہ کوشش کریں۔',
      },
    },
    app: {
      tabs: {
        today: 'آج',
        alerts: 'الرٹس',
        herd: 'ریوڑ',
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
        noneFound: 'اس ہفتے کوئی جانور روزانہ چارے سے کم کمائی نہیں کر رہا۔',
        viewBreakdown: 'خسارے والے جانور دیکھیں',
        hideBreakdown: 'تفصیل بند کریں',
        perDay: '/دن',
        perWeek: '/ہفتہ',
        avgLitres: '۷ دن اوسط',
        feedCost: 'چارہ حصہ',
        noLosingAnimals: 'اس وقت ہر دودھ والا جانور اپنا چارہ نکال رہا ہے۔',
      },
      alerts: {
        heading: 'کھلے الرٹس',
        empty: 'تمام الرٹس حل ہو چکے ہیں۔ باڑے کا رجسٹر صاف ہے۔',
        markResolved: 'حل شدہ نشان لگائیں',
        resolving: 'محفوظ ہو رہا ہے…',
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
          sevenDay: '۷ دن رجحان',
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
        empty: 'ابھی کوئی جانور درج نہیں ہے۔ ترتیبات میں پہلا جانور شامل کریں۔',
        viewAll: 'مکمل ریوڑ رجسٹر کھولیں',
        snapshotHeading: 'ریوڑ کا خلاصہ',
      },
      animalDetail: {
        backToHerd: 'ریوڑ پر واپس',
        profitBreakdown: 'روزانہ منافع کا حساب',
        avgLitres7: '۷ دن اوسط دودھ',
        milkRevenueDay: 'دودھ آمدن / دن',
        feedCostDay: 'چارہ خرچ / دن',
        netProfitDay: 'خالص منافع / دن',
        holdZeroNote: 'دودھ روک پر ہے — روک ختم ہونے تک آمدن ۰ روپے شمار ہوگی۔',
        costPerLitreLabel: 'فارم لاگت فی لیٹر (۷ دن)',
        editStatusHeading: 'جانور کی حالت بدلیں',
        statusLabel: 'حالت',
        holdDateLabel: 'دودھ روک کی آخری تاریخ',
        clearHold: 'روک ختم کریں',
        saveChanges: 'حالت محفوظ کریں',
        saving: 'محفوظ ہو رہا ہے…',
        saved: 'رجسٹر میں محفوظ ہو گیا۔',
        timelineHeading: 'گزشتہ ۸ دن کا کھاتہ',
        noRecords: 'گزشتہ ۸ دنوں میں اس جانور کا کوئی ریکارڈ نہیں ہے۔',
        notFound: 'یہ جانور اس فارم رجسٹر میں موجود نہیں ہے۔',
      },
      settings: {
        heading: 'فارم اور ریوڑ کی ترتیبات',
        farmSection: 'فارم کی تفصیلات',
        farmName: 'فارم کا نام',
        district: 'ضلع',
        milkPrice: 'دودھ کی قیمت (روپے / لیٹر)',
        munshiPin: 'منشی ۴ ہندسوں کا پن',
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
      },
      loading: 'آج کا فارم رجسٹر کھل رہا ہے…',
      noFarmTitle: 'اس اکاؤنٹ سے کوئی فارم منسلک نہیں',
      noFarmBody: 'روزانہ دودھ، چارے اور الرٹس دیکھنے کے لیے اپنا فارم بنائیں۔',
      retry: 'دوبارہ کوشش کریں',
    },
  },
};
