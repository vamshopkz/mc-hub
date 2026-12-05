// ВРЕМЕННЫЕ тесты «ИИ MC HUB отвечает на вопросы» (не публиковать). Запуск: QA_RUN() → { pass, fail, total, fails }
// [фраза или [шаги с общим ctx], ожидание]. kind: null — это просьба сделать (ответ не проверяем).
window.QA_TESTS = [
  // --- просьбы: ИИ должен предложить сделать, а не отвечать ---
  ['сделай золотого домера', { kind: null }],
  ['хочу скин крипера в шапке', { kind: null }],
  ['мод: огромный злой монстр', { kind: null }],
  ['чит летать', { kind: null }],
  ['золотой домер', { kind: null }],
  ['шейдер розовая вода', { kind: null }],
  ['Скин: ниндзя в красном худи с наушниками', { kind: null }],
  ['создай мод с драконом', { kind: null }],
  ['нарисуй котика в короне', { kind: null }],
  ['давай мод на мебель', { kind: null }],
  ['крипер в новогодней шапке', { kind: null }],
  ['чит: искать алмазы и золото', { kind: null }],
  ['Мод: добрый синий робот-помощник', { kind: null }],
  ['девочка с розовыми волосами в платье', { kind: null }],
  ['сделай портал', { kind: null }],
  ['короче сделай мне скин домера пж', { kind: null }],
  ['добавь корону', { kind: null }],
  ['сделай его синим', { kind: null }],
  ['хочу чит на бессмертие', { kind: null }],
  ['нубик-зомби', { kind: null }],
  ['Шейдер: снег, звёзды и северное сияние', { kind: null }],
  ['привет сделай скин крипера', { kind: null }],
  // --- болтовня ---
  ['привет', { kind: 'chat', has: /Привет/ }],
  ['Привет!', { kind: 'chat' }],
  ['здравствуйте', { kind: 'chat' }],
  ['как дела', { kind: 'chat', has: /отлично/ }],
  ['как дела у тебя?', { kind: 'chat' }],
  ['спасибо', { kind: 'chat', has: /Пожалуйста/ }],
  ['спасибо большое', { kind: 'chat' }],
  ['круто', { kind: 'chat' }],
  ['ты молодец', { kind: 'chat' }],
  ['ты кто', { kind: 'chat', has: /ИИ MC HUB/ }],
  ['кто ты такой?', { kind: 'chat' }],
  ['как тебя зовут', { kind: 'chat' }],
  ['пока', { kind: 'chat', has: /Пока/ }],
  ['хахаха', { kind: 'chat' }],
  ['мне скучно', { kind: 'chat', ask: /Мод|Чит|Скин/ }],
  ['ок', { kind: 'chat' }],
  ['ты тупой', { kind: 'chat', has: /стараюсь/ }],
  // --- просьба в виде вопроса ---
  ['можешь сделать золотого домера?', { kind: 'can', offer: /домер/ }],
  ['сможешь нарисовать крипера в шапке?', { kind: 'can', offer: /крипер.*шапк/ }],
  ['умеешь делать скины?', { kind: 'can', noOffer: 1, has: /скин/i }],
  ['а ты можешь сделать мод?', { kind: 'can', noOffer: 1, has: /мод/ }],
  ['можно скин домера', { kind: 'can', offer: /скин домера/ }],
  ['можешь сделать чит на полёт', { kind: 'can', has: /уже есть.*Полёт/ }],
  ['можешь сделать чит чтобы светиться в темноте', { kind: 'can', offer: /чит.*светиться в темноте/ }],
  ['ты умеешь делать шейдеры', { kind: 'can', noOffer: 1 }],
  ['золотой домер?', { kind: 'can', offer: /домер/ }],
  ['можешь сделать мод с драконом?', { kind: 'can', has: /Драконы/ }],
  ['можешь помочь?', { kind: 'can', noOffer: 1 }],
  ['ты умеешь отвечать на вопросы?', { kind: 'can', noOffer: 1, has: /отвечать на вопросы/ }],
  ['можешь рассказать про крипера?', { kind: 'question', topic: 'creeper' }],
  ['можешь сказать где найти алмазы', { kind: 'question', topic: 'diamond', facet: 'where' }],
  // --- мобы ---
  ['как приручить волка', { kind: 'question', topic: 'wolf', facet: 'tame', has: /кост/ }],
  ['как приручить волка?', { kind: 'question', topic: 'wolf', facet: 'tame' }],
  ['приручить волка', { kind: 'question', topic: 'wolf', facet: 'tame' }],
  ['чем кормить кошку', { kind: 'question', topic: 'cat', facet: 'food', has: /треск/ }],
  ['как приручить кота', { kind: 'question', topic: 'cat', facet: 'tame' }],
  ['кто такой крипер', { kind: 'question', topic: 'creeper', facet: 'what', has: /взрыва/ }],
  ['крипир что это', { kind: 'question', topic: 'creeper' }],
  ['что такое эндермен', { kind: 'question', topic: 'enderman', facet: 'what' }],
  ['кто такой эндермэн', { kind: 'question', topic: 'enderman' }],
  ['эндермены опасные?', { kind: 'question', topic: 'enderman' }],
  ['сколько здоровья у вардена', { kind: 'question', topic: 'warden', facet: 'hp', has: /500/ }],
  ['сколько сердец у крипера', { kind: 'question', topic: 'creeper', facet: 'hp', has: /10 сердец/ }],
  ['сколько здоровья у дракона', { kind: 'question', topic: 'dragon', facet: 'hp', has: /200/ }],
  ['сколько жизней у иссушителя', { kind: 'question', topic: 'wither', facet: 'hp', has: /600/ }],
  ['что выпадает из ифрита', { kind: 'question', topic: 'blaze', facet: 'drop', has: /стерж/ }],
  ['что падает с эндермена', { kind: 'question', topic: 'enderman', facet: 'drop', has: /жемчуг/i }],
  ['что выпадает с крипера', { kind: 'question', topic: 'creeper', facet: 'drop', has: /Порох/ }],
  ['как найти эндермена', { kind: 'question', topic: 'enderman', facet: 'where' }],
  ['как победить дракона', { kind: 'question', topic: 'dragon', facet: 'fight', has: /кристалл/ }],
  ['как убить эндер дракона', { kind: 'question', topic: 'dragon', facet: 'fight' }],
  ['как победить иссушителя', { kind: 'question', topic: 'wither', facet: 'fight' }],
  ['как призвать иссушителя', { kind: 'question', topic: 'wither', facet: 'summon', has: /песка душ/ }],
  ['как сделать железного голема', { kind: 'question', topic: 'iron_golem', facet: 'summon', has: /тыкв/ }],
  ['как сделать снеговика', { kind: 'question', topic: 'snow_golem', facet: 'summon', has: /снега/ }],
  ['как приручить лошадь', { kind: 'question', topic: 'horse', facet: 'tame' }],
  ['как кататься на свинье', { kind: 'question', topic: 'pig', facet: 'ride', has: /морков/ }],
  ['как приручить лису', { kind: 'question', topic: 'fox', facet: 'tame', has: /ягод/ }],
  ['можно ли приручить лису', { kind: 'question', topic: 'fox', facet: 'tame' }],
  ['как приручить попугая', { kind: 'question', topic: 'parrot', facet: 'tame', has: /печенье/ }],
  ['чем кормить панду', { kind: 'question', topic: 'panda', facet: 'food', has: /Бамбук/ }],
  ['что едят пчёлы', { kind: 'question', topic: 'bee', facet: 'food', has: /цвет/ }],
  ['что ест лиса', { kind: 'question', topic: 'fox', facet: 'food', has: /ягод/ }],
  ['как размножить коров', { kind: 'question', topic: 'cow', facet: 'food', has: /Пшениц/ }],
  ['как разводить овец', { kind: 'question', topic: 'sheep', facet: 'food' }],
  ['как приручить крипера', { kind: 'question', topic: 'creeper', has: /нельзя/ }],
  ['где живут аксолотли', { kind: 'question', topic: 'axolotl', facet: 'where', has: /пышн/ }],
  ['аксолотль чем кормить', { kind: 'question', topic: 'axolotl', facet: 'food' }],
  ['кто такой житель', { kind: 'question', topic: 'villager', facet: 'what' }],
  ['где найти слизней', { kind: 'question', topic: 'slime', facet: 'where', has: /болот/ }],
  ['где найти пиглинов', { kind: 'question', topic: 'piglin', facet: 'where' }],
  ['как подружиться с пиглинами', { kind: 'question', topic: 'piglin', facet: 'tame', has: /золот/ }],
  ['как убить хранителя', { kind: 'question', topic: 'warden', facet: 'fight', has: /Крадись|не драться/ }],
  ['откуда берутся фантомы', { kind: 'question', topic: 'phantom', facet: 'where', has: /3 дня/ }],
  ['почему зомби горят', { kind: 'question', topic: 'zombie', has: /солнц/ }],
  // --- руды и предметы ---
  ['где найти алмазы', { kind: 'question', topic: 'diamond', facet: 'where', has: /58/ }],
  ['алмазы где найти', { kind: 'question', topic: 'diamond', facet: 'where' }],
  ['на какой высоте искать алмазы', { kind: 'question', topic: 'diamond', facet: 'where' }],
  ['где найти алмази', { kind: 'question', topic: 'diamond', facet: 'where' }],
  ['где найти незерит', { kind: 'question', topic: 'netherite', facet: 'where', has: /15/ }],
  ['где найти изумруды', { kind: 'question', topic: 'emerald', facet: 'where', has: /гор/ }],
  ['где найти железо', { kind: 'question', topic: 'iron', facet: 'where' }],
  ['на каком уровне редстоун', { kind: 'question', topic: 'redstone', facet: 'where' }],
  ['зачем нужен лазурит', { kind: 'question', topic: 'lapis', facet: 'use', has: /зачарован/ }],
  ['как скрафтить верстак', { kind: 'question', topic: 'crafting_table', facet: 'craft', has: /4 доски/ }],
  ['как сделать верстак', { kind: 'question', topic: 'crafting_table', facet: 'craft' }],
  ['как сделать портал в ад', { kind: 'question', topic: 'nether_portal', facet: 'craft', has: /обсидиан/ }],
  ['как сделать портал в край', { kind: 'question', topic: 'end_portal', facet: 'craft', has: /очи|око/i }],
  ['как сделать стол зачарований', { kind: 'question', topic: 'ench_table', facet: 'craft', has: /2 алмаза/ }],
  ['как сделать маяк', { kind: 'question', topic: 'beacon', facet: 'craft', has: /звезда/ }],
  ['что делает маяк', { kind: 'question', topic: 'beacon', facet: 'use', has: /пирамид/ }],
  ['как сделать алмазную кирку', { kind: 'question', topic: 'gear', has: /алмаз/ }],
  ['как сделать незеритовый меч', { kind: 'question', topic: 'gear', has: /кузнечн/ }],
  ['какой самый лучший меч', { kind: 'question', topic: 'gear', has: /незерит/ }],
  ['как сделать железную броню', { kind: 'question', topic: 'gear', has: /железн/ }],
  ['как сделать TNT', { kind: 'question', topic: 'tnt', facet: 'craft', has: /пороха/ }],
  ['как сделать кровать', { kind: 'question', topic: 'bed', facet: 'craft', has: /шерсти/ }],
  ['как сделать факел', { kind: 'question', topic: 'torch', facet: 'craft' }],
  ['как сделать печку', { kind: 'question', topic: 'furnace', facet: 'craft', has: /булыжник/ }],
  ['как сделать седло', { kind: 'question', topic: 'saddle', has: /сундук/ }],
  ['где найти элитры', { kind: 'question', topic: 'elytra', facet: 'where', has: /Город/ }],
  ['как получить трезубец', { kind: 'question', topic: 'trident', has: /утопленн/ }],
  ['что такое тотем бессмертия', { kind: 'question', topic: 'totem' }],
  ['как сделать поводок', { kind: 'question', topic: 'lead', facet: 'craft', has: /слизь/ }],
  ['как сделать компас', { kind: 'question', topic: 'compass', facet: 'craft', has: /красн/ }],
  ['как сделать железную дверь', { kind: 'question', topic: 'door', facet: 'craft' }],
  ['где взять мёд', { kind: 'question', topic: 'honey' }],
  ['где найти медь', { kind: 'question', topic: 'copper', facet: 'where' }],
  ['как сделать золотое яблоко', { kind: 'question', topic: 'golden_apple', facet: 'craft', has: /8 золотых/ }],
  ['как получить звезду незера', { kind: 'question', topic: 'nether_star', has: /иссушител/ }],
  // --- места ---
  ['где найти деревню', { kind: 'question', topic: 'village', facet: 'where' }],
  ['как найти крепость края', { kind: 'question', topic: 'stronghold', facet: 'where', has: /око/i }],
  ['где искать бастион', { kind: 'question', topic: 'bastion', facet: 'where' }],
  ['как найти древний город', { kind: 'question', topic: 'ancient_city', facet: 'where' }],
  ['что такое глубокая тьма', { kind: 'question', topic: 'deep_dark' }],
  ['как попасть в ад', { kind: 'question', topic: 'nether', facet: 'where', has: /обсидиан/ }],
  ['как попасть в край', { kind: 'question', topic: 'the_end', facet: 'where', has: /око/i }],
  ['что в крепости нижнего мира', { kind: 'question', topic: 'fortress' }],
  // --- общие ---
  ['как не умереть в первую ночь', { kind: 'question', topic: 'first_night', has: /верстак/ }],
  ['как пропустить ночь', { kind: 'question', topic: 'skip_night', has: /кроват/ }],
  ['какие есть команды', { kind: 'question', topic: 'commands', has: /gamemode/ }],
  ['как включить читы в мире', { kind: 'question', topic: 'cheats_on', has: /Активировать читы/ }],
  ['как сварить зелье', { kind: 'question', topic: 'potions', has: /нарост/ }],
  ['как зачаровать меч', { kind: 'question', topic: 'enchant', has: /Острота/ }],
  ['как вылечить зомби жителя', { kind: 'question', topic: 'cure_zombie', has: /золотое яблоко/ }],
  ['кто создал майнкрафт', { kind: 'question', topic: 'about_mc', has: /Нотч/ }],
  ['сколько длится день в майнкрафте', { kind: 'question', topic: 'day_len', has: /20 минут/ }],
  ['какой самый сильный моб', { kind: 'question', topic: 'strongest', has: /Хранитель/ }],
  ['как играть с другом', { kind: 'question', topic: 'multiplayer' }],
  ['что лучше bedrock или java', { kind: 'question', topic: 'editions' }],
  ['как дышать под водой', { kind: 'question', topic: 'underwater' }],
  ['как летать в майнкрафте', { kind: 'question', topic: 'fly', has: /элитр/ }],
  ['как торговать с жителями', { kind: 'question', topic: 'trading' }],
  ['какая высота мира', { kind: 'question', topic: 'world_height', has: /320/ }],
  ['привет, как приручить волка?', { kind: 'question', topic: 'wolf', facet: 'tame', has: /^Привет!/ }],
  // --- блогеры и персонажи ---
  ['кто такой херобрин', { kind: 'question', topic: 'herobrine', has: /легенд/ }],
  ['кто такой домер', { kind: 'question', topic: 'domer', has: /ютубер/, ask: /Домер/ }],
  ['кто такой компот', { kind: 'question', topic: 'kompot' }],
  ['кто такой мистер бист', { kind: 'question', topic: 'mrbeast' }],
  ['кто такой нубик', { kind: 'question', topic: 'nubik' }],
  ['кто такой стив', { kind: 'question', topic: 'steve' }],
  ['кто такой лололошка', { kind: 'question', topic: 'lololoshka' }],
  // --- про MC HUB и ИИ ---
  ['как поставить скин', { kind: 'question', topic: 'app:install_skin', has: /Гардероб/ }],
  ['как установить скин в майнкрафт', { kind: 'question', topic: 'app:install_skin' }],
  ['как установить мод', { kind: 'question', topic: 'app:install_mod', has: /Наборы параметров поведения/ }],
  ['как скачать шейдер', { kind: 'question', topic: 'app:install_mod' }],
  ['мод не работает', { kind: 'question', topic: 'app:not_working', has: /1\.21\.80/ }],
  ['почему не работает мод', { kind: 'question', topic: 'app:not_working' }],
  ['как удалить мод', { kind: 'question', topic: 'app:remove' }],
  ['что ты умеешь', { kind: 'question', topic: 'app:ai_can', has: /скины/ }],
  ['ты настоящий ии?', { kind: 'question', topic: 'app:ai_real', has: /без интернета/ }],
  ['ты бот?', { kind: 'question', topic: 'app:ai_real' }],
  ['кто тебя создал', { kind: 'question', topic: 'app:ai_maker' }],
  ['это бесплатно?', { kind: 'question', topic: 'app:free', has: /бесплатно/ }],
  ['сколько стоит майнкрафт', { kind: 'question', topic: 'mc_price' }],
  ['сколько модов в mc hub', { kind: 'question', topic: 'app:counts', has: /Модов — \d+/ }],
  ['сколько тут скинов', { kind: 'question', topic: 'app:counts', has: /\d{3,}/ }],
  ['что такое шейдер', { kind: 'question', topic: 'app:define', has: /Шейдер/ }],
  ['что такое мод', { kind: 'question', topic: 'app:define' }],
  ['что такое моя сборка', { kind: 'question', topic: 'app:build', has: /один пак/ }],
  ['как опубликовать скин', { kind: 'question', topic: 'app:publish', has: /Для всех/ }],
  ['на какой версии работает', { kind: 'question', topic: 'app:version', has: /1\.21\.80/ }],
  ['как обновить приложение', { kind: 'question', topic: 'app:update', has: /ОБНОВИТЬ/ }],
  ['где найти блоки из мода', { kind: 'question', topic: 'app:where_items' }],
  ['как сделать свой скин', { kind: 'question', topic: 'app:make_skin', has: /Создать скин/ }],
  ['как нарисовать свой скин', { kind: 'question', topic: 'app:editor', has: /Крути/ }],
  ['как сделать скин', { kind: 'question', topic: 'app:make_skin', has: /Создать скин/ }],
  ['как сделать скин домера', { kind: 'question', offer: /скин домера/ }],
  ['как сделать мод на самолеты', { kind: 'question', has: /Самолёты/ }],
  ['как сделать мод', { kind: 'question', noOffer: 1, has: /опиши/i }],
  ['как нарисовать крипера в шапке', { kind: 'question', offer: /скин крипера в шапке/ }],
  ['как сделать крипера', { kind: 'question', offer: /крипера/ }],
  ['как сделать золотого домера', { kind: 'question', offer: /золотого домера/ }],
  ['что умеют самолеты', { kind: 'question', has: /Самолёты/ }],
  ['расскажи про мод фастфуд', { kind: 'question', has: /Фастфуд/ }],
  ['есть мод на больницу?', { kind: 'question', has: /Да, есть!.*больница/i }],
  ['есть ли мод на лифты', { kind: 'question', has: /Лифты/ }],
  ['есть мод на пылесос?', { kind: 'question', offer: /мод пылесос/ }],
  // --- уточнения по прошлой теме (ctx.qaTopic) ---
  [['кто такой волк', 'а как его приручить?'], { kind: 'question', topic: 'wolf', facet: 'tame' }],
  [['расскажи про лошадь', 'а чем её кормить'], { kind: 'question', topic: 'horse', facet: 'food' }],
  [['что такое ифрит', 'а где он живёт'], { kind: 'question', topic: 'blaze', facet: 'where' }],
  [['кто такой эндермен', 'сколько у него здоровья'], { kind: 'question', topic: 'enderman', facet: 'hp', has: /40/ }],
  [['где найти алмазы', 'а зачем они нужны'], { kind: 'question', topic: 'diamond', facet: 'use' }],
  [['кто такая панда', 'Чем кормить?'], { kind: 'question', topic: 'panda', facet: 'food' }],
  [['что такое крипер', 'Как победить?'], { kind: 'question', topic: 'creeper', facet: 'fight' }],
  [['как приручить волка', 'Как победить?'], { kind: 'question', topic: 'wolf', facet: 'fight' }],
  [['что такое маяк', 'Как скрафтить?'], { kind: 'question', topic: 'beacon', facet: 'craft' }],
  // --- не знает: честно говорит ---
  ['кто такой гарри поттер', { kind: 'question', unknown: 1 }],
  ['почему небо синее', { kind: 'question', unknown: 1 }],
  ['сколько будет два плюс два', { kind: 'question', unknown: 1 }],
  ['а как его приручить?', { kind: 'question', unknown: 1 }]
];
window.QA_RUN = function () {
  const strip = s => String(s || '').replace(/<[^>]+>/g, ' ');
  const res = [];
  for (const [ph, ex] of QA_TESTS) {
    const steps = [].concat(ph), ctx = {}; let r = null, k;
    const errs = [];
    try { for (const s of steps) { k = MC.ai.qa.kind(s, ctx); r = MC.ai.qa.answer(s, ctx); } } catch (e) { errs.push('ошибка: ' + e); }
    if ('kind' in ex && k !== ex.kind) errs.push('kind=' + k);
    if (r && ex.kind !== null) {
      const tx = strip(r.text);
      if (!tx.trim() || /undefined|null|NaN/.test(tx)) errs.push('пустой/битый текст');
      if (ex.topic && r.topic !== ex.topic) errs.push('тема=' + r.topic);
      if (ex.facet && r.facet !== ex.facet) errs.push('грань=' + r.facet);
      if (ex.has && !ex.has.test(tx)) errs.push('нет ' + ex.has);
      if (ex.offer && !(r.offer && ex.offer.test(r.offer))) errs.push('offer=' + r.offer);
      if (ex.noOffer && r.offer) errs.push('лишний offer=' + r.offer);
      if (ex.unknown && !r.unknown) errs.push('должен не знать, а ответил: ' + r.topic);
      if (!ex.unknown && r.unknown) errs.push('не знает');
      if (ex.ask && !(r.ask || []).some(a => ex.ask.test(a))) errs.push('чипы ' + JSON.stringify(r.ask));
    }
    res.push({ phrase: steps.join(' → '), ok: !errs.length, errs, kind: k, topic: r && r.topic, facet: r && r.facet, text: r && strip(r.text).slice(0, 140) });
  }
  // обход всей базы: каждая тема и каждая её грань отвечает без ошибок
  const qa = MC.ai.qa, LBL = { where: 'Где найти?', tame: 'Как приручить?', ride: 'Как кататься?', food: 'Чем кормить?', fight: 'Как победить?', drop: 'Что выпадает?', hp: 'Сколько здоровья?', summon: 'Как призвать?', craft: 'Как скрафтить?', use: 'Зачем нужно?' };
  let sweep = 0; const sweepFails = [];
  for (const tp of qa.topics) {
    const ctx = {};
    let r = null;
    try { r = qa.answer('расскажи про ' + tp.n.toLowerCase().replace(/\s*\(.*\)$/, ''), ctx); } catch (e) { sweepFails.push(tp.k + ': ' + e); continue; }
    if (!r || !strip(r.text).trim() || /undefined|NaN/.test(r.text)) sweepFails.push(tp.k + ': пусто');
    ctx.qaTopic = tp.k;
    for (const f in LBL) {
      if (!(f === 'hp' ? tp.hp != null : tp[f] && typeof tp[f] === 'string')) continue;
      const c2 = { qaTopic: tp.k }; let a;
      try { a = qa.answer(LBL[f], c2); } catch (e) { sweepFails.push(tp.k + '/' + f + ': ' + e); continue; }
      sweep++;
      if (!a || a.topic !== tp.k || /undefined|NaN/.test(a.text)) sweepFails.push(tp.k + '/' + f + ': ' + (a && a.topic) + ' ' + (a && a.facet));
    }
  }
  const fails = res.filter(x => !x.ok);
  return { pass: res.length - fails.length, fail: fails.length, total: res.length, topics: qa.topics.length, sweep, sweepFails, fails };
};
