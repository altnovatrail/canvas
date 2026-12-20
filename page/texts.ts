// Every word of the samples page, in English and in Russian, one table for each, by the rules of
// translations the UI packages share. The page speaks the language of the device: the first of
// navigator.languages that the tables have, looked up by truncating the tag, and English for any
// other. The template, page/index.html, holds the English words of the screen, for a reader of the
// template, and the words for a device where the script does not run in both languages; the script
// writes each word of the template again in the page's language. A notice is no text of the page's:
// it comes from spec's release, legal-<n>.tar.gz, in English, which is the text in force, with its
// gist in the page's language. The statements and where the file goes are the page's words, here.
// A count stands after a label and a colon, «штрихов: 3», so that no word takes a plural form.

/** The kinds of task the samples page offers: a sheet and a workbook's page. */
export type TaskKind = "sheet" | "workbook";

/** The languages of the page: the platform's languages of the interface. */
export type PageLanguage = "en" | "ru";

/** The words of the template, by what they name, which the script writes in the page's language. */
const RU_TEMPLATE = {
  title: "NovaTrail — страница образцов",
  heading: "Страница образцов",
  startTitle: "Начало",
  purpose: "Для чего этот образец",
  session: "Сеанс образца ребёнка",
  noticeTitle: "Уведомление",
  statements: "Заявления",
  begin: "Начать",
  openTitle: "Открыть образец",
  openFile: "Файл образца:",
  view: "Образец из файла",
  restart: "Начать заново",
  work: "Письмо и разметка",
  task: "Задача:",
  personal: "На листе нет ничего личного: имени, подписи, школы, контактов.",
  notices: "Лицензии кода в этом файле",
};

/** What a form of markup still lacks, said to the writer, before the sample can be saved. */
const RU_LACKS = {
  groups: "Каждая группа штрихов должна быть ровно в одной части. Начните разметку заново.",
  text: (part: number) =>
    `У части ${part} нет текста: впишите, что в ней написано, или опишите рисунок.`,
  crossedFinal: (part: number) => `Часть ${part} зачёркнута, поэтому в ней нет итогового ответа.`,
  firstErrorPlace: "Первая ошибка указана у части, которой нет.",
  crossedError: (part: number) => `Часть ${part} зачёркнута: первой ошибки в ней быть не может.`,
  answer: "Впишите итоговый ответ так, как он написан.",
  mirroredOne: "Зеркальную цифру отмечают, только когда итоговый ответ один и разборчив.",
  rewrittenBlank: "На пустом листе нечего отмечать как зачёркнутое.",
  emptyNote: (box: string) => `Окошко ${box} пустое: отмечать в нём нечего.`,
  boxValue: (box: string) => `Впишите значение окошка ${box} так, как оно написано.`,
};

/** What the start still lacks before writing: the purpose, the code, the statements. */
const RU_START_LACKS = {
  purpose: "Выберите, для чего образец.",
  code: "Введите свой код писавшего или попросите новый.",
  childCode: "Введите код ребёнка — тот, что вписан в его форму согласия.",
  childNew:
    "Сеанс начинается с кодом из принятой формы: впишите новый код в форму, а когда организатор её примет, откройте страницу заново и введите код.",
  codeShape: "Код писавшего — от 6 до 16 цифр и заглавных латинских букв.",
  childCodeShape: "Код ребёнка — от 6 до 16 цифр и заглавных латинских букв.",
  statements: "Отметьте все заявления: без них дальше нельзя.",
};

/** Why a purpose is closed, or what an open one is limited to. */
const RU_PURPOSE_NOTES = {
  measurementNoSet: "Закрыт, пока текст согласия на образцы замера не утверждён.",
  evalSetNoSet:
    "Закрыт, пока текст согласия на него не утверждён: образец публикуется с модулем навсегда.",
  evalSetNoModule:
    "Закрыт: в этой сборке нет задач модулей, а в eval-набор модуля идут образцы только его задач.",
  childNoSet:
    "Закрыт, пока текст согласия на него не утверждён: образец ребёнка делается только по утверждённой форме родителя или опекуна.",
};

/** The statements without which the adult goes no further: of age, and of the
 * right to make the agreement where the adult lives, and of the form of the set's
 * version, signed and accepted — for a child's session, the parent's or guardian's (П-10). */
const RU_STATEMENTS = {
  adult: "Мне 18 лет или больше, и по законам места, где я живу, я вправе заключить этот договор.",
  form: (version: string) => `Форма согласия версии ${version} подписана и принята организатором.`,
  childForm: (version: string) =>
    `Отдельная письменная форма родителя или опекуна этого ребёнка версии ${version} с кодом, введённым выше, подписана и принята организатором.`,
};

/** Where the file goes once it is saved, as each set's notice says: by the
 * organizer's upload link, which works for 12 hours at most from the session, and then
 * off the device. */
const RU_HAND_OVER = {
  measurement:
    "Отправьте файл организатору замера по ссылке на загрузку, которую он дал: она работает не дольше 12 часов. Когда организатор получит файл, сотрите его с устройства.",
  evalSet:
    "Отправьте файл организатору eval-набора по ссылке на загрузку, которую он дал: она работает не дольше 12 часов. В modules образец вносит он. Когда он получит файл, сотрите его с устройства.",
  child:
    "Отправьте файл организатору — не pull request, — по ссылке на загрузку, которую он дал для этого сеанса: она работает не дольше 12 часов. Когда организатор получит файл, сотрите его с устройства.",
};

/** The words of the page's screen. */
const RU_TEXTS = {
  about:
    "Здесь взрослый пишет от руки решение задачи, а страница сохраняет образец файлом на этом устройстве.",
  version: (version: string) => `Версия страницы: ${version}.`,
  github: "Страницу скачивают с GitHub, и GitHub видел IP-адрес того, кто её скачал.",
  purpose: { measurement: "замер", evalSet: "eval-набор модуля", child: "сеанс образца ребёнка" },
  /** The step of the code, for an adult's own code and for a child's. The template holds the
   * adult's words too, so that every label has its text before the script runs. */
  code: {
    measurement: {
      legend: "Код писавшего",
      own: "ввести свой код",
      new: "новый писавший",
      typed: "Ваш код:",
    },
    child: {
      legend: "Код ребёнка",
      own: "ввести код из формы согласия",
      new: "новый код для формы — без ребёнка",
      typed: "Код из формы:",
    },
  },
  newCode: (code: string) =>
    `Ваш новый код: ${code}. Запишите его: по нему отзывают согласие на образцы замера, а страница его не запомнит.`,
  newChildCode: (code: string, version: string) =>
    `Новый код ребёнка: ${code}. Впишите его в форму согласия родителя или опекуна версии ${version}: по нему отзывают согласие и удаляют образцы ребёнка. Страница его не запомнит.`,
  notice: (purpose: string, version: string) => `Уведомление: ${purpose}, тексты версии ${version}`,
  /** A legal text's gist in the page's language, before the English text, which is the one in
   * force. */
  gist: (gist: string) => `Коротко: ${gist}`,
  inEnglish: "Ниже — полный текст уведомления. Действует он, на английском языке.",
  summary: (purpose: string, code: string | undefined, version: string, child = false) =>
    `${purpose}${code ? `, ${child ? "код ребёнка" : "код писавшего"} ${code}` : ""}, тексты версии ${version}.`,
  /** Who writes and who marks up in a child's session. */
  childWrites: "Пишет ребёнок. Размечаете вы — со слов ребёнка, после письма.",
  /** Where Safari on an iPad puts a download, which the page cannot see; its menu named in English
   * too, for the Russian page of Apple's guide did not show the passage. */
  ipadDownloads:
    "На iPad проверьте до сохранения, куда Safari кладёт загрузки: «Настройки» → «Приложения» → Safari → «Загрузки» (Settings → Apps → Safari → Downloads). Нужно «На iPad» (On My iPad), а не iCloud Drive: иначе файл ребёнка уйдёт в облако Apple.",
  restart:
    "Назначение, код и заявления можно сменить только новым открытием страницы, а написанное не сохранено. Начать заново?",
  offline:
    "Страница работает без сети: всё, что ей нужно, — в этом файле. Образец сохраняется файлом на этом устройстве.",
  /** What the picker calls a task, by its kind. */
  taskKind: { sheet: "Лист", workbook: "Тетрадь" } satisfies Record<TaskKind, string>,
  task: (kind: string, id: string) => `${kind}: ${id}`,
  /** A template's instance, by its seed. */
  instance: (kind: string, id: string, seed: string) => `${kind}: ${id}, зерно ${seed}`,
  bank: (path: string) => `Банк ${path}`,
  /** The group of a module's tasks, which only an eval set takes. */
  module: (module: string) => `Модуль ${module}`,
  writer: "Кто писал:",
  writerOwn: "взрослый, своим почерком",
  writerChild: "взрослый, подражая детскому почерку",
  markup: "Разметить",
  markupAgain: "Разметить заново",
  noStrokes: "На листе нет штрихов: образец пустого листа.",
  changed: "Лист изменился после разметки — разметьте его заново.",
  crop: "Так лист увидит модель:",
  cropBox: (box: string) => `Окошко ${box}: так его увидит модель`,
  parts: "Части решения — в том порядке, в каком оно читается.",
  part: (n: number, groups: readonly string[]) => `Часть ${n}: группы ${groups.join(", ")}`,
  show: "Показать на листе",
  join: "Слить со следующей",
  part_: "Разъединить",
  up: "Выше",
  down: "Ниже",
  kind: "Вид:",
  kindText: "текст",
  kindDrawing: "рисунок",
  partText: "Что написано (рисунок — словами, со всеми числами и подписями):",
  crossedOut: "зачёркнута",
  illegible: "написана неразборчиво нарочно",
  /** The same flag in a child's session: whether on purpose, the adult marking it up cannot
   * know. */
  illegibleChild: "написана неразборчиво — не прочесть и со слов ребёнка",
  finalAnswer: "итоговый ответ задачи",
  firstError: "Первая ошибка в решении:",
  noError: "ошибки нет",
  answer: "Итоговый ответ, как написан:",
  mirrored: "в ответе цифра написана зеркально",
  rewritten: "в ответе что-то зачёркнуто и написано заново",
  box: (box: string) => `Окошко ${box}`,
  empty: "пустое",
  read: "Что в нём:",
  readValue: "значение",
  readIllegible: "неразборчиво",
  readAmbiguous: "можно прочесть по-разному",
  value: "Значение, как написано:",
  save: "Сохранить образец",
  saved: (id: string) => `Образец ${id} сохранён в загрузки.`,
  lacks: "Чтобы сохранить, осталось:",
  startLacks: "Чтобы начать, осталось:",
  leave: "Написанное не сохранено. Перейти к другой задаче?",
  frame: (part: number, of: number) => `Часть ${part} из ${of}`,
  boxFrame: (box: string) => `Окошко ${box}`,
};

/** The words of the mode that opens a sample file: what the file says, field by field,
 * and what the page does with it — nothing but show it. */
const RU_OPEN = {
  about:
    "Файл образца открывается здесь, на этом устройстве, и никуда не уходит: страница его не меняет, не сохраняет и не показывает ИИ. Посмотрите, нет ли в штрихах и текстах имени, подписи, школы или контактов.",
  notRead: (why: string) =>
    `Страница не может прочесть этот файл как образец: в нём не то, что пишет протокол novatrail.eval.v1. Что именно, говорит читатель файла: ${why}`,
  back: "К началу",
  fileTitle: "Образец",
  taskTitle: "Задача",
  pictureTitle: "Штрихи",
  picture: (shown: number) => `Лист из файла, видимых штрихов: ${shown}`,
  hidden: (count: number) =>
    `показать стёртое — и очищенное, и снятое отменой: оно тоже в файле, штрихов: ${count}`,
  cropsTitle: "Вырезки — то, что увидит модель",
  markupTitle: "Разметка",
  noMarkup: "Разметки в файле нет.",
  truthTitle: "Истина по местам ответа",
  notesTitle: "Отметки",
  partsTitle: "Части решения",
  firstError: "Первая ошибка:",
  id: "ID",
  purpose: "Назначение",
  purposeMeasurement: RU_TEXTS.purpose.measurement,
  purposeEvalSet: RU_TEXTS.purpose.evalSet,
  writer: "Кто писал",
  writerAdult: RU_TEXTS.writerOwn,
  writerAdultAsChild: RU_TEXTS.writerChild,
  writerChild: "ребёнок",
  origin: "Откуда",
  person: "написан человеком",
  synthetic: (seed: string) => `синтетический, зерно ${seed}`,
  code: "Код писавшего",
  license: "Лицензия",
  textSet: "Версия набора текстов",
  canvasVersion: "Версия canvas",
  ink: "Штрихи в файле",
  history: (events: number) => `история письма, событий: ${events}`,
  geometry: "итоговая геометрия",
  none: "не указано",
  source: "Источник",
  fromModules: "релиз modules",
  fromTutor: "файл открытых видов tutor",
  fromFile: "файл задач вне релиза",
  tag: "Тег",
  module: "Модуль и версия",
  packageDigest: "Дайджест пакета",
  bank: "Банк",
  fileDigest: "Дайджест файла",
  bankDigest: "Дайджест банка",
  task: "ID задачи",
  seed: "Зерно экземпляра",
  openView: "Дайджест открытого вида",
  sheetCrops: "Лист",
  boxCrops: RU_TEXTS.box,
  cropHeight: (height: number) => `цифра ${height} px`,
  slot: (place: string) => `Место ${place}`,
  value: (value: string) => `«${value}»`,
  blank: "пусто",
  illegible: "неразборчиво",
  ambiguous: "можно прочесть по-разному",
  noFinalAnswer: "итогового ответа нет",
  severalFinalAnswers: "итоговых ответов несколько",
  mirrored: "цифра написана зеркально",
  crossedOutNote: "зачёркнуто и написано заново",
  part: (n: number, kind: string, strokes: number) => `Часть ${n}: ${kind}, штрихов ${strokes}`,
  kindText: "текст",
  kindDrawing: "рисунок",
  crossedOut: "зачёркнута",
  illegiblePart: "написана неразборчиво",
  finalAnswer: "итоговый ответ задачи",
  firstErrorAt: (part: number) => `в части ${part}`,
};

/** Every word of the page in one language, by the part of the page that says it. */
export interface PageWords {
  /** The language's tag, the page's `lang`. */
  readonly lang: PageLanguage;
  readonly template: Readonly<typeof RU_TEMPLATE>;
  readonly lacks: Readonly<typeof RU_LACKS>;
  readonly startLacks: Readonly<typeof RU_START_LACKS>;
  readonly purposeNotes: Readonly<typeof RU_PURPOSE_NOTES>;
  readonly statements: Readonly<typeof RU_STATEMENTS>;
  readonly handOver: Readonly<typeof RU_HAND_OVER>;
  readonly texts: Readonly<typeof RU_TEXTS>;
  readonly open: Readonly<typeof RU_OPEN>;
}

const RU: PageWords = {
  lang: "ru",
  template: RU_TEMPLATE,
  lacks: RU_LACKS,
  startLacks: RU_START_LACKS,
  purposeNotes: RU_PURPOSE_NOTES,
  statements: RU_STATEMENTS,
  handOver: RU_HAND_OVER,
  texts: RU_TEXTS,
  open: RU_OPEN,
};

const EN_TEXTS: PageWords["texts"] = {
  about:
    "Here an adult writes the solution of a task by hand, and the page saves the sample as a file on this device.",
  version: (version: string) => `Page version: ${version}.`,
  github:
    "The page is downloaded from GitHub, and GitHub saw the IP address of whoever downloaded it.",
  purpose: {
    measurement: "measurement",
    evalSet: "eval set of a module",
    child: "child's sample session",
  },
  code: {
    measurement: {
      legend: "Writer's code",
      own: "enter my code",
      new: "a new writer",
      typed: "Your code:",
    },
    child: {
      legend: "Child's code",
      own: "enter the code from the consent form",
      new: "a new code for a form — without the child",
      typed: "Code from the form:",
    },
  },
  newCode: (code: string) =>
    `Your new code: ${code}. Write it down: consent to the measurement samples is withdrawn by it, and the page will not remember it.`,
  newChildCode: (code: string, version: string) =>
    `The child's new code: ${code}. Write it into the parent's or guardian's consent form of version ${version}: consent is withdrawn and the child's samples are deleted by it. The page will not remember it.`,
  notice: (purpose: string, version: string) => `Notice: ${purpose}, texts of version ${version}`,
  gist: (gist: string) => `In short: ${gist}`,
  inEnglish: "The full text of the notice follows: it is the text in force.",
  summary: (purpose: string, code: string | undefined, version: string, child = false) =>
    `${purpose.charAt(0).toUpperCase()}${purpose.slice(1)}${code ? `, ${child ? "child's code" : "writer's code"} ${code}` : ""}, texts of version ${version}.`,
  childWrites: "The child writes. You mark it up — from what the child says, after the writing.",
  ipadDownloads:
    "On an iPad, check before saving where Safari puts downloads: Settings → Apps → Safari → Downloads. It must be On My iPad, not iCloud Drive: otherwise the child's file goes to Apple's cloud.",
  restart:
    "The purpose, the code and the statements change only when the page is opened anew, and what is written is not saved. Start again?",
  offline:
    "The page works without the network: everything it needs is in this file. The sample is saved as a file on this device.",
  taskKind: { sheet: "Sheet", workbook: "Workbook" },
  task: (kind: string, id: string) => `${kind}: ${id}`,
  instance: (kind: string, id: string, seed: string) => `${kind}: ${id}, seed ${seed}`,
  bank: (path: string) => `Bank ${path}`,
  module: (module: string) => `Module ${module}`,
  writer: "Who wrote:",
  writerOwn: "an adult, in their own hand",
  writerChild: "an adult, imitating a child's hand",
  markup: "Mark up",
  markupAgain: "Mark up again",
  noStrokes: "The sheet has no strokes: a sample of a blank sheet.",
  changed: "The sheet changed after the markup — mark it up again.",
  crop: "This is how the model will see the sheet:",
  cropBox: (box: string) => `Box ${box}: how the model will see it`,
  parts: "The parts of the solution — in the order it is read.",
  part: (n: number, groups: readonly string[]) => `Part ${n}: groups ${groups.join(", ")}`,
  show: "Show on the sheet",
  join: "Join with the next",
  part_: "Split",
  up: "Up",
  down: "Down",
  kind: "Kind:",
  kindText: "text",
  kindDrawing: "drawing",
  partText: "What is written (a drawing — in words, with all its numbers and labels):",
  crossedOut: "crossed out",
  illegible: "written illegibly on purpose",
  illegibleChild: "written illegibly — unreadable from the child's words too",
  finalAnswer: "the task's final answer",
  firstError: "The first error in the solution:",
  noError: "no error",
  answer: "The final answer, as written:",
  mirrored: "a digit of the answer is written mirrored",
  rewritten: "something in the answer is crossed out and written again",
  box: (box: string) => `Box ${box}`,
  empty: "empty",
  read: "What is in it:",
  readValue: "a value",
  readIllegible: "illegible",
  readAmbiguous: "can be read more than one way",
  value: "The value, as written:",
  save: "Save the sample",
  saved: (id: string) => `Sample ${id} is saved to the downloads.`,
  lacks: "Still needed to save:",
  startLacks: "Still needed to begin:",
  leave: "What is written is not saved. Go to another task?",
  frame: (part: number, of: number) => `Part ${part} of ${of}`,
  boxFrame: (box: string) => `Box ${box}`,
};

const EN: PageWords = {
  lang: "en",
  template: {
    title: "NovaTrail — samples page",
    heading: "Samples page",
    startTitle: "Start",
    purpose: "What this sample is for",
    session: "A child's sample session",
    noticeTitle: "Notice",
    statements: "Statements",
    begin: "Begin",
    openTitle: "Open a sample",
    openFile: "Sample file:",
    view: "The sample from the file",
    restart: "Start again",
    work: "Writing and markup",
    task: "Task:",
    personal: "There is nothing personal on the sheet: no name, signature, school or contacts.",
    notices: "Licenses of the code in this file",
  },
  lacks: {
    groups: "Each group of strokes must be in exactly one part. Start the markup again.",
    text: (part: number) =>
      `Part ${part} has no text: write in what it says, or describe the drawing.`,
    crossedFinal: (part: number) => `Part ${part} is crossed out, so it holds no final answer.`,
    firstErrorPlace: "The first error is set at a part that does not exist.",
    crossedError: (part: number) => `Part ${part} is crossed out: the first error cannot be in it.`,
    answer: "Write in the final answer as it is written.",
    mirroredOne:
      "A mirrored digit is marked only when there is one final answer and it is legible.",
    rewrittenBlank: "A blank sheet has nothing to mark as crossed out.",
    emptyNote: (box: string) => `Box ${box} is empty: there is nothing in it to mark.`,
    boxValue: (box: string) => `Write in the value of box ${box} as it is written.`,
  },
  startLacks: {
    purpose: "Choose what the sample is for.",
    code: "Enter your writer's code or ask for a new one.",
    childCode: "Enter the child's code — the one written in their consent form.",
    childNew:
      "The session begins with the code of an accepted form: write the new code into the form, and once the organizer accepts it, open the page anew and enter the code.",
    codeShape: "A writer's code is 6 to 16 digits and capital Latin letters.",
    childCodeShape: "A child's code is 6 to 16 digits and capital Latin letters.",
    statements: "Tick every statement: without them you cannot go on.",
  },
  purposeNotes: {
    measurementNoSet: "Closed until the text of the consent to measurement samples is approved.",
    evalSetNoSet:
      "Closed until the text of the consent to it is approved: the sample is published with the module forever.",
    evalSetNoModule:
      "Closed: this build has no tasks of modules, and a module's eval set takes samples of its own tasks alone.",
    childNoSet:
      "Closed until the text of the consent to it is approved: a child's sample is made only under an approved form of the parent or guardian.",
  },
  statements: {
    adult: "I am 18 or older, and under the laws of where I live I may make this agreement.",
    form: (version: string) =>
      `The consent form of version ${version} is signed and accepted by the organizer.`,
    childForm: (version: string) =>
      `A separate written form of this child's parent or guardian, of version ${version}, with the code entered above, is signed and accepted by the organizer.`,
  },
  handOver: {
    measurement:
      "Send the file to the organizer of the measurement by the upload link they gave you: it works for 12 hours at most. Once the organizer has the file, erase it from the device.",
    evalSet:
      "Send the file to the organizer of the eval set by the upload link they gave you: it works for 12 hours at most. The organizer brings the sample into modules. Once they have the file, erase it from the device.",
    child:
      "Send the file to the organizer — not as a pull request — by the upload link they gave you for this session: it works for 12 hours at most. Once the organizer has the file, erase it from the device.",
  },
  texts: EN_TEXTS,
  open: {
    about:
      "The sample file opens here, on this device, and goes nowhere: the page does not change it, save it or show it to AI. Look for a name, a signature, a school or contacts in its strokes and texts.",
    notRead: (why: string) =>
      `The page cannot read this file as a sample: it does not hold what the protocol novatrail.eval.v1 writes. What exactly, the file's reader says: ${why}`,
    back: "Back to the start",
    fileTitle: "Sample",
    taskTitle: "Task",
    pictureTitle: "Strokes",
    picture: (shown: number) => `The sheet from the file, strokes shown: ${shown}`,
    hidden: (count: number) =>
      `show what was erased — cleared and undone alike: it is in the file too, strokes: ${count}`,
    cropsTitle: "Crops — what the model will see",
    markupTitle: "Markup",
    noMarkup: "The file has no markup.",
    truthTitle: "The truth by the places of the answer",
    notesTitle: "Notes",
    partsTitle: "The parts of the solution",
    firstError: "The first error:",
    id: "ID",
    purpose: "Purpose",
    purposeMeasurement: EN_TEXTS.purpose.measurement,
    purposeEvalSet: EN_TEXTS.purpose.evalSet,
    writer: "Who wrote",
    writerAdult: EN_TEXTS.writerOwn,
    writerAdultAsChild: EN_TEXTS.writerChild,
    writerChild: "a child",
    origin: "Origin",
    person: "written by a person",
    synthetic: (seed: string) => `synthetic, seed ${seed}`,
    code: "Writer's code",
    license: "License",
    textSet: "Version of the set of texts",
    canvasVersion: "Version of canvas",
    ink: "Strokes in the file",
    history: (events: number) => `the history of writing, events: ${events}`,
    geometry: "the final geometry",
    none: "not given",
    source: "Source",
    fromModules: "a release of modules",
    fromTutor: "tutor's file of open views",
    fromFile: "a file of tasks outside a release",
    tag: "Tag",
    module: "Module and version",
    packageDigest: "Digest of the package",
    bank: "Bank",
    fileDigest: "Digest of the file",
    bankDigest: "Digest of the bank",
    task: "Task ID",
    seed: "Seed of the instance",
    openView: "Digest of the open view",
    sheetCrops: "Sheet",
    boxCrops: EN_TEXTS.box,
    cropHeight: (height: number) => `digit ${height} px`,
    slot: (place: string) => `Place ${place}`,
    value: (value: string) => `“${value}”`,
    blank: "blank",
    illegible: "illegible",
    ambiguous: "can be read more than one way",
    noFinalAnswer: "no final answer",
    severalFinalAnswers: "more than one final answer",
    mirrored: "a digit written mirrored",
    crossedOutNote: "crossed out and written again",
    part: (n: number, kind: string, strokes: number) => `Part ${n}: ${kind}, strokes: ${strokes}`,
    kindText: "text",
    kindDrawing: "drawing",
    crossedOut: "crossed out",
    illegiblePart: "written illegibly",
    finalAnswer: "the task's final answer",
    firstErrorAt: (part: number) => `in part ${part}`,
  },
};

/** The page's words by language, each a tag in lower case. A map, not an object: a tag such as
 * "constructor" finds nothing of an object's prototype in it. */
export const WORDS: ReadonlyMap<string, PageWords> = new Map([
  ["en", EN],
  ["ru", RU],
]);

/** The language a tag finds in the tables by RFC 4647's Lookup: the tag cut from the right a
 * subtag at a time — a subtag of one letter going with the one after it — until a table has it. */
function lookup(tag: string): PageWords | undefined {
  let range = tag.trim().toLowerCase();
  while (range !== "") {
    const words = WORDS.get(range);
    if (words !== undefined) return words;
    let cut = range.lastIndexOf("-");
    if (cut >= 2 && range[cut - 2] === "-") cut -= 2;
    range = cut > 0 ? range.slice(0, cut) : "";
  }
  return undefined;
}

/** The words for the device's languages, in its order of preference: the first a table has, else
 * English. */
export function wordsFor(languages: readonly string[]): PageWords {
  for (const tag of languages) {
    const words = lookup(tag);
    if (words !== undefined) return words;
  }
  return EN;
}

/** The words of this page, in the device's language, chosen once as the page loads: the device's
 * languages do not change under an open page. */
const PAGE = wordsFor(globalThis.navigator?.languages ?? []);

/** The page's language, its `lang` and its element's. */
export const LANG = PAGE.lang;
export const TEMPLATE = PAGE.template;
export const LACKS = PAGE.lacks;
export const START_LACKS = PAGE.startLacks;
export const PURPOSE_NOTES = PAGE.purposeNotes;
export const STATEMENTS = PAGE.statements;
export const HAND_OVER = PAGE.handOver;
export const TEXTS = PAGE.texts;
export const OPEN = PAGE.open;
