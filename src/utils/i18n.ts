export type Locale = 'en' | 'bn';

export interface CopyDictionary {
  brand: string;
  lockTitleEnv: string;
  lockTitleClaim: string;
  lockSubtitleEnv: string;
  lockSubtitleClaim: string;
  passcodeLabel: string;
  passcodePlaceholder: string;
  confirmPasscodeLabel: string;
  confirmPasscodePlaceholder: string;
  unlockButton: string;
  unlockingButton: string;
  claimButton: string;
  claimingButton: string;
  envTipNotice: string;
  navCamera: string;
  navQueue: string;
  navDeploy: string;
  lockAction: string;
  cameraLive: string;
  cameraUnavailableTitle: string;
  cameraUnavailableHint: string;
  snapSampleFrame: string;
  uploadPhoto: string;
  flipCamera: string;
  gridOverlay: string;
  screenFlash: string;
  captionPlaceholder: string;
  shutterAria: string;
  burstHint: string;
  queueTitle: string;
  waitingLabel: string;
  sendingLabel: string;
  sentLabel: string;
  failedLabel: string;
  queueEmptyTitle: string;
  queueEmptyBody: string;
  retryBtn: string;
  retryAllBtn: string;
  clearSentBtn: string;
  removeBtn: string;
  telegramMissingBanner: string;
  telegramReadyText: string;
  deployModalTitle: string;
  deployModalIntro: string;
  closeLabel: string;
  mismatchError: string;
  minLengthError: string;
  rateLimitNote: string;
  autoClickMode: string;
  autoClickIntervalLabel: string;
  autoClickAmountLabel: string;
  autoClickStart: string;
  autoClickStop: string;
  autoClickSecondsUnit: string;
  autoClickPicsUnit: string;
  autoClickHint: string;
  autoClickDone: string;
  autoPurgeNotice: string;
}

export const COPY: Record<Locale, CopyDictionary> = {
  en: {
    brand: 'ShutterRelay',
    lockTitleEnv: 'Enter Studio Passcode',
    lockTitleClaim: 'Set Access Passcode',
    lockSubtitleEnv:
      'Verified against your server environment variable. Every photo routes exclusively to your configured Telegram admin.',
    lockSubtitleClaim:
      'No ACCESS_PASSWORD secret was detected yet. Set an initial passcode for this session, or configure ACCESS_PASSWORD in environment variables.',
    passcodeLabel: 'Access Passcode',
    passcodePlaceholder: 'Enter passcode',
    confirmPasscodeLabel: 'Confirm Passcode',
    confirmPasscodePlaceholder: 'Re-enter passcode',
    unlockButton: 'Unlock Camera',
    unlockingButton: 'Verifying...',
    claimButton: 'Set Passcode & Open Camera',
    claimingButton: 'Securing...',
    envTipNotice:
      'Production tip: set ACCESS_PASSWORD, TELEGRAM_BOT_TOKEN, and TELEGRAM_ADMIN_ID in your host environment secrets.',
    navCamera: 'Viewfinder',
    navQueue: 'Queue',
    navDeploy: 'Deploy Guide',
    lockAction: 'Lock',
    cameraLive: 'Live Optical Feed',
    cameraUnavailableTitle: 'Camera Feed Unavailable',
    cameraUnavailableHint:
      'Allow camera access in your browser or use a sample frame / photo upload below to test instant Telegram queue delivery.',
    snapSampleFrame: 'Snap Sample Frame',
    uploadPhoto: 'Upload Photo',
    flipCamera: 'Flip Camera',
    gridOverlay: 'Grid',
    screenFlash: 'Flash',
    captionPlaceholder: 'Optional caption for next shot...',
    shutterAria: 'Capture photo and send to Telegram',
    burstHint: 'Rapid taps automatically queue in waiting order and upload one by one.',
    queueTitle: 'Delivery Queue',
    waitingLabel: 'Waiting',
    sendingLabel: 'Sending',
    sentLabel: 'Sent',
    failedLabel: 'Failed',
    queueEmptyTitle: 'Ready for First Shot',
    queueEmptyBody:
      'Every capture uploads immediately and is automatically removed from browser storage once sent.',
    retryBtn: 'Retry',
    retryAllBtn: 'Retry Failed',
    clearSentBtn: 'Clear Sent',
    removeBtn: 'Remove',
    telegramMissingBanner:
      'Set TELEGRAM_BOT_TOKEN and TELEGRAM_ADMIN_ID in environment variables to enable live Telegram delivery.',
    telegramReadyText: 'Admin Bot Connected',
    deployModalTitle: 'Hosting & Environment Setup',
    deployModalIntro:
      'Deploy with server-side environment secrets so your passcode, bot token, and admin ID never leak to browsers.',
    closeLabel: 'Close',
    mismatchError: 'Passcodes do not match.',
    minLengthError: 'Passcode must be at least 4 characters.',
    rateLimitNote: 'Waiting for Telegram cooldown',
    autoClickMode: 'Auto Click Mode',
    autoClickIntervalLabel: 'Delay Time',
    autoClickAmountLabel: 'Photo Amount',
    autoClickStart: 'Start Auto Click',
    autoClickStop: 'Stop Auto Click',
    autoClickSecondsUnit: 'sec',
    autoClickPicsUnit: 'pics',
    autoClickHint: 'Waits the set time, then snaps the set photo amount one by one.',
    autoClickDone: 'Auto Click complete',
    autoPurgeNotice: 'Sent & removed from browser storage',
  },
  bn: {
    brand: 'ShutterRelay',
    lockTitleEnv: 'স্টুডিও পাসকোড দিন',
    lockTitleClaim: 'অ্যাক্সেস পাসকোড সেট করুন',
    lockSubtitleEnv:
      'সার্ভার এনভায়রনমেন্ট ভ্যারিয়েবল থেকে পাসকোড যাচাই করা হবে। তোলা প্রতিটি ছবি শুধুমাত্র নির্ধারিত টেলিগ্রাম অ্যাডমিনের কাছেই যাবে।',
    lockSubtitleClaim:
      'এখনো ACCESS_PASSWORD সেট করা হয়নি। আপাতত একটি পাসকোড সেট করুন, অথবা হোস্টিং এনভায়রনমেন্ট ভ্যারিয়েবলে ACCESS_PASSWORD যোগ করুন।',
    passcodeLabel: 'অ্যাক্সেস পাসকোড',
    passcodePlaceholder: 'পাসকোড লিখুন',
    confirmPasscodeLabel: 'পাসকোড নিশ্চিত করুন',
    confirmPasscodePlaceholder: 'আবার পাসকোড লিখুন',
    unlockButton: 'ক্যামেরা খুলুন',
    unlockingButton: 'যাচাই হচ্ছে...',
    claimButton: 'পাসকোড সেট করে ক্যামেরা খুলুন',
    claimingButton: 'সংরক্ষণ হচ্ছে...',
    envTipNotice:
      'হোস্টিংয়ের সময় এনভায়রনমেন্ট ভ্যারিয়েবলে ACCESS_PASSWORD, TELEGRAM_BOT_TOKEN এবং TELEGRAM_ADMIN_ID সেট করুন।',
    navCamera: 'ক্যামেরা',
    navQueue: 'কিউ তালিকা',
    navDeploy: 'হোস্টিং',
    lockAction: 'লক',
    cameraLive: 'ক্যামেরা ফিড',
    cameraUnavailableTitle: 'ক্যামেরা পাওয়া যায়নি',
    cameraUnavailableHint:
      'ব্রাউজারে ক্যামেরার অনুমতি দিন অথবা নিচের স্যাম্পল ফ্রেম বা ছবি আপলোড করে টেলিগ্রাম কিউ টেস্ট করুন।',
    snapSampleFrame: 'স্যাম্পল ছবি তুলুন',
    uploadPhoto: 'ছবি আপলোড',
    flipCamera: 'ক্যামেরা ঘোরান',
    gridOverlay: 'গ্রিড',
    screenFlash: 'ফ্ল্যাশ',
    captionPlaceholder: 'ছবির সাথে ক্যাপশন লিখুন (ঐচ্ছিক)...',
    shutterAria: 'ছবি তুলে টেলিগ্রামে পাঠান',
    burstHint: 'একটার পর একটা ছবি তুললে বাকিগুলো কিউ-তে অপেক্ষা করে আস্তে আস্তে বটে চলে যাবে।',
    queueTitle: 'ডেলিভারি কিউ',
    waitingLabel: 'অপেক্ষায়',
    sendingLabel: 'যাচ্ছে',
    sentLabel: 'পাঠানো হয়েছে',
    failedLabel: 'ব্যর্থ',
    queueEmptyTitle: 'প্রথম ছবির জন্য প্রস্তুত',
    queueEmptyBody:
      'প্রতিটি ছবি সাথে সাথে টেলিগ্রামে পাঠানো হয় এবং পাঠানো হলেই ব্রাউজার স্টোরেজ থেকে মুছে যায়।',
    retryBtn: 'আবার পাঠান',
    retryAllBtn: 'সবগুলো আবার পাঠান',
    clearSentBtn: 'পাঠানো তালিকা মুছুন',
    removeBtn: 'বাদ দিন',
    telegramMissingBanner:
      'লাইভ টেলিগ্রাম ডেলিভারির জন্য এনভায়রনমেন্ট ভ্যারিয়েবলে TELEGRAM_BOT_TOKEN এবং TELEGRAM_ADMIN_ID সেট করুন।',
    telegramReadyText: 'অ্যাডমিন বট যুক্ত',
    deployModalTitle: 'হোস্টিং ও এনভায়রনমেন্ট সেটআপ',
    deployModalIntro:
      'সার্ভার-সাইড এনভায়রনমেন্ট ভ্যারিয়েবল ব্যবহার করুন যাতে আপনার পাসকোড, বট টোকেন এবং অ্যাডমিন আইডি নিরাপদ থাকে।',
    closeLabel: 'বন্ধ করুন',
    mismatchError: 'দুটি পাসকোড মিলছে না।',
    minLengthError: 'পাসকোড কমপক্ষে ৪ অক্ষরের হতে হবে।',
    rateLimitNote: 'টেলিগ্রাম বিরতির জন্য অপেক্ষা করছে',
    autoClickMode: 'অটো ক্লিক মোড',
    autoClickIntervalLabel: 'সময় বিরতি',
    autoClickAmountLabel: 'ছবির সংখ্যা',
    autoClickStart: 'অটো ক্লিক শুরু',
    autoClickStop: 'অটো ক্লিক থামান',
    autoClickSecondsUnit: 'সেকেন্ড',
    autoClickPicsUnit: 'টি ছবি',
    autoClickHint: 'নির্ধারিত সময় পরপর নির্ধারিত সংখ্যক ছবি অটোমেটিক তুলবে।',
    autoClickDone: 'অটো ক্লিক সম্পন্ন হয়েছে',
    autoPurgeNotice: 'পাঠানো হয়েছে ও স্টোরেজ থেকে মুছে ফেলা হয়েছে',
  },
};
