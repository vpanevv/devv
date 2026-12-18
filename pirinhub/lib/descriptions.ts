import type { Item } from "./model";

// Only replace the generic seeded copy. Preserve the editor’s own descriptions.
const descriptions: Record<string, [string, string]> = {
  cleaning: [
    "Find cleaners in Razlog for a regular visit, a seasonal deep clean or a changeover between guests.",
    "Намери помощ за редовно почистване, основно освежаване на дома или подготовка на апартамент за нови гости в Разлог.",
  ],
  veterinarians: [
    "Find veterinary care in Razlog and check practice hours before you travel with your pet.",
    "Намери ветеринар в Разлог и провери приемното време, преди да тръгнеш с любимеца си.",
  ],
  "car-repair": [
    "Compare garages in Razlog by service and opening hours. Ask about your car model when you call.",
    "Разгледай автосервизите в Разлог и попитай за ремонт или обслужване на твоя модел автомобил.",
  ],
  plumbers: [
    "Find a plumber for leaks, blocked drains or fixture installation. Check which providers visit your address.",
    "Потърси водопроводчик в Разлог за теч, запушване или монтаж. Провери кои специалисти работят на адрес.",
  ],
  dentists: [
    "Explore dentists in Razlog, check their working languages and call a practice to ask about a visit.",
    "Открий зъболекар в Разлог, провери на какви езици работи и се свържи с кабинета за преглед.",
  ],
  electricians: [
    "Find electricians serving Razlog for wiring, lighting and electrical repairs at home or at work.",
    "Намери електротехник в Разлог за осветление, окабеляване или ремонт на инсталацията у дома и в офиса.",
  ],
  hairdressers: [
    "Explore local salons for cuts, styling and colour. Check opening hours and contact a stylist directly.",
    "Разгледай фризьорските салони в Разлог за подстригване, прическа или боядисване и се свържи директно с фризьор.",
  ],
  "property-management": [
    "Find teams that look after homes in Razlog, from key handovers to routine checks while you are away.",
    "Намери екип в Разлог, който да се грижи за имота ти, да предава ключове и да го проверява в твое отсъствие.",
  ],
  accountants: [
    "Compare accounting services in Razlog for self-employment, payroll and small businesses.",
    "Разгледай счетоводни услуги в Разлог за свободни професии, заплати и малък бизнес.",
  ],
  babysitters: [
    "Find babysitters in Razlog and ask directly about experience, languages and availability for your dates.",
    "Намери детегледачка в Разлог и попитай за опит, езици и свободни часове за избраните дни.",
  ],
  pharmacies: [
    "Check pharmacy hours and phone a local branch to ask whether a particular item is in stock.",
    "Провери работното време на аптеките в Разлог и попитай по телефона за наличност.",
  ],
  massage: [
    "Explore massage studios in Razlog and compare the treatments and prices each studio lists.",
    "Разгледай студиата за масаж в Разлог и сравни публикуваните процедури и цени.",
  ],
  gyms: [
    "Compare local gyms, opening hours and visitor options before your first workout in Razlog.",
    "Разгледай фитнесите в Разлог и провери работното време и условията за еднократно посещение.",
  ],
};
export function localIntro(c: Item) {
  const copy = descriptions[c.id];
  return {
    ...c,
    intro_en:
      copy && c.intro_en.startsWith("Find local providers for ")
        ? copy[0]
        : c.intro_en.replace("across the Pirin region", "in Razlog"),
    intro_bg:
      copy && c.intro_bg.startsWith("Открийте местни специалисти в раздел")
        ? copy[1]
        : c.intro_bg.replace("в Пиринския край", "в Разлог"),
  };
}
