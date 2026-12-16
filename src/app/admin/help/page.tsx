"use client";

import { useRole } from "@/components/admin/AdminShell";
import { Card } from "@/components/admin/ui";
import { Role, ROLE_LABELS, roleAtLeast } from "@/lib/roles";

/** Bo'lim qaysi roldan boshlab ko'rinishini bildiradi */
const ACCESS_LABEL: Record<Role, string> = {
  admin: "Hamma xodimlar",
  superadmin: "Super admin va Egasi",
  owner: "Faqat Egasi",
};
const ACCESS_STYLE: Record<Role, string> = {
  admin: "border-green-500/40 text-green-300",
  superadmin: "border-sky-500/40 text-sky-300",
  owner: "border-gold/40 text-gold",
};

interface Section {
  min: Role;
  icon: string;
  title: string;
  intro?: string;
  steps: string[];
}

const SECTIONS: Section[] = [
  {
    min: "admin",
    icon: "🔑",
    title: "Kirish va chiqish",
    steps: [
      "Panelga kirish uchun sizga berilgan parolni kiriting. Har rolning (admin / super admin / egasi) o'z paroli bor.",
      "Ishni tugatgach, «↪ Chiqish» tugmasini bosing (kompyuterda chap menyuda, telefonda yuqorida) — ayniqsa umumiy qurilmada.",
    ],
  },
  {
    min: "admin",
    icon: "🧾",
    title: "Buyurtmalar bilan ishlash",
    intro: "Asosiy ish shu yerda: yangi buyurtmalarni qabul qilib, bosqichma-bosqich yakunlaysiz.",
    steps: [
      "Yangi buyurtma kelganda ovozli signal chaladi. Birinchi marta ekranni bir bosib ovozni «yoqib» qo'ying; brauzer bildirishnoma so'rasa — ruxsat bering (shu bilan boshqa oyna ochiq bo'lsa ham xabar ko'rasiz).",
      "Buyurtmani ochsangiz: mijoz ismi, telefoni (bosib qo'ng'iroq qilasiz), manzil yoki xarita, tanlagan taomlar va jami summa ko'rinadi.",
      "Qadamlar: «👨‍🍳 Qabul qilish» → «✅ Tayyor» → yetkazib berish bo'lsa «🚗 Yo'lga chiqdi» → «📦 Topshirildi». Olib ketish bo'lsa to'g'ridan «📦 Topshirildi».",
      "«Bekor» — faqat chindan kerak bo'lganda (mijoz voz kechdi, ulgurmaymiz va h.k.).",
      "Har bir qadamda mijozga Telegram orqali avtomatik xabar boradi — qo'lda yozish shart emas. Mijozga alohida xabarlar emas, bitta yangilanib boradigan xabar boradi (chalkashmaydi).",
      "Telegram guruhidagi kartada buyurtma qaysi bosqichda ekani ko'rinib turadi: ✅ bajarilgan · joriy bosqich ajratilgan · ⚪️ qolgan. Holat o'zgarsa o'sha karta o'zi yangilanadi — alohida kuzatib o'tirish shart emas.",
      "Yuqorida filtr bor: «Faol» (ishdagi buyurtmalar) · «Bugun» · «Hammasi». Qidiruvdan raqam, ism yoki telefon bo'yicha toping.",
      "Telegram guruhidagi xabardagi tugmalardan ham to'g'ridan-to'g'ri qabul qilsa yoki bekor qilsa bo'ladi.",
    ],
  },
  {
    min: "admin",
    icon: "📱",
    title: "Mijoz uchun sayt va ilova",
    intro: "Mijozlar nimani ko'radi — bilib turganingiz foydali (so'rasalar tushuntirasiz).",
    steps: [
      "Til: mijoz saytni O'zbek, Rus yoki Ingliz tilida ko'rishi mumkin (yuqoridagi 🌐 tugma — ochiluvchi ro'yxat). Standart — O'zbek; tanlov qurilmada eslab qolinadi. Admin panel esa doim o'zbekcha.",
      "Ko'rinish (mavzu): mijoz to'q (klassik) yoki ochiq-qizil mavzuni tanlashi mumkin (🌐 yonidagi rangli tugma). Standart — klassik.",
      "Buyurtma berish: mijoz Telegram orqali ham, to'g'ridan-to'g'ri saytdan ham (Telegramsiz) buyurtma bera oladi. Telefonda ham qulay ishlaydi.",
      "Holatni kuzatish: mijoz «Buyurtmalarim» bo'limida yoki Telegramdagi bitta yangilanib boradigan xabarda buyurtma holatini real vaqtda ko'radi.",
      "Narx va chegirma: siz Menyuda qo'ygan narx va chegirmalar saytda darhol aks etadi (chegirmali narx hamma joyda ko'rinadi).",
    ],
  },
  {
    min: "admin",
    icon: "🍲",
    title: "Menyuni boshqarish",
    intro: "Kategoriya va taomlarni shu yerdan qo'shasiz, narx va chegirmani o'zgartirasiz.",
    steps: [
      "Kategoriya qo'shish: «+» tugmasi → nomi (masalan «Shashlik») va emoji.",
      "Taom qo'shish: nomi, qisqa tavsif, o'lcham(lar) va har biriga narx, rasm (yuklash mumkin).",
      "Chegirma: taomga foiz (%) qo'ysangiz, chegirmali narx saytda va menyuda hamma joyda avtomatik ko'rinadi.",
      "Vaqtincha yashirish: taom yoki kategoriyani «faolsizlantirish» — o'chirmasdan menyudan olib turasiz.",
      "O'chirish: «O'chirish» tugmasi — tasdiqlash so'raladi (tasodifan o'chib ketmasligi uchun).",
      "Rasmlar o'zi tartibga solinadi: taom rasmini almashtirsangiz yoki taomni butunlay o'chirsangiz, eski rasm xotiradan (Cloudinary) avtomatik o'chadi — qo'lda tozalash shart emas.",
      "Menyu bo'sh bo'lsa, «Namuna menyuni yuklash» bilan tez boshlab olishingiz mumkin.",
    ],
  },
  {
    min: "superadmin",
    icon: "📱",
    title: "Stol QR kodlari",
    intro: "Stolda o'tirgan mijoz QR orqali menyuni ochib buyurtma bersin.",
    steps: [
      "Sahifada stollar uchun QR kodlar chiqadi.",
      "«🖨 Chop etish» bilan chiqarib, har bir stolga qo'ying. Mijoz skanerlaganda menyu ochiladi.",
    ],
  },
  {
    min: "owner",
    icon: "📊",
    title: "Statistika",
    intro: "Savdo holatini kuzatish.",
    steps: [
      "Tushum, eng ko'p sotilgan taomlar, to'lov va olish turi (yetkazib berish/olib ketish), kunlik tushum ko'rinadi.",
      "Yuqoridan kun oralig'ini tanlang.",
      "Telegramdan ham: guruhda «/hisobot» (bugungi) yoki «/hisobot 7» (so'nggi 7 kun) yozing.",
    ],
  },
  {
    min: "owner",
    icon: "📣",
    title: "Chegirma e'loni",
    intro: "Mijozlarga chegirmalar haqida Telegram orqali ommaviy xabar yuborish.",
    steps: [
      "Avval Menyuda kerakli taomlarga chegirma qo'ying.",
      "Bu sahifada xabar matni va hozirgi chegirmalar ro'yxati ko'rinadi.",
      "«📣 E'lon qilish» — xabar mijozlarga yuboriladi. Jarayonni «⏸ To'xtatish» va keyin «Davom ettirish» mumkin.",
      "Xabar faqat obuna bo'lgan mijozlarga boradi (voz kechganlarga yuborilmaydi).",
    ],
  },
  {
    min: "owner",
    icon: "👥",
    title: "Mijozlar",
    intro: "Botga kirgan va buyurtma bergan odamlar ro'yxati (yon menyuda yoki telefonda tepada 👥).",
    steps: [
      "Har kim botda /start bossa yoki buyurtma bersa — avtomatik ro'yxatga tushadi: ismi, @username, telefoni, nechta buyurtma bergani va qachon qo'shilgani.",
      "Yuqorida qisqa hisob: jami foydalanuvchi, obunachilar (chegirma xabarlariga) va buyurtma berganlar soni.",
      "Qidiruv: ism, @username yoki telefon bo'yicha. Ro'yxat eng yangi mijozdan boshlanadi (eng ko'pi 300 ta ko'rsatiladi, qolganini qidiruv orqali toping).",
      "@username ustiga bossangiz — mijozning Telegram profiliga o'tasiz (to'g'ridan-to'g'ri yozsangiz bo'ladi).",
      "Eslatma: bu ro'yxat ulanganidan keyin botga kirganlarni to'liq ko'rsatadi. Ilgari kirib hech buyurtma bermagan odamlar faqat botga qayta kirsa yoki buyurtma bersa paydo bo'ladi.",
    ],
  },
  {
    min: "owner",
    icon: "🎟",
    title: "Promo-kodlar",
    intro: "Mijozlarga chegirma kodlari berish va har bir kodning samarasini kuzatish (E'lon sahifasida, pastda).",
    steps: [
      "«🎟 Promo-kodlar» bo'limida yangi kod yarating: Kod (masalan ZAFAR10), turi (foiz % yoki so'mda belgilangan), chegirma miqdori, minimal buyurtma, nechta marta ishlatilishi, amal muddati va izoh/kampaniya nomi (masalan «Zafarobod guruhi»). «➕ Kod qo'shish» bosing.",
      "🌐 «Asosiy sahifada ko'rsatilsin»: yoqilgan bo'lsa kod bosh sahifada reklama bo'lib chiqadi (hamma ko'radi). Faqat bitta guruh uchun maxsus kod bo'lsa — o'chirib qo'ying: u saytda ko'rinmaydi, faqat kodni bilganlar ishlatadi (shunda qaysi guruh buyurtma berganini aniq bilasiz).",
      "Har kod yonida: nechta marta ishlatilgani 📊 va qancha tushum 💰 kelgani ko'rinadi — qaysi reklama ishlayotganini shundan bilasiz.",
      "Kodni vaqtincha o'chirib qo'yish (yon tugma) yoki butunlay o'chirish mumkin. O'chirilgan kod buyurtmalariga ta'sir qilmaydi.",
      "Mijoz buyurtma rasmiylashtirayotganda kodni kiritib «Qo'llash» bossa — chegirma qo'llanadi. Buyurtma kartangizda ham qaysi kod va qancha chegirma berilgani ko'rinadi.",
    ],
  },
  {
    min: "owner",
    icon: "⚙️",
    title: "Sozlamalar",
    intro: "Do'kon ma'lumotlari va bot sozlamalari.",
    steps: [
      "Do'kon nomi, telefon, manzil, ish vaqti, Instagram, yetkazib berish narxi va minimal buyurtmani shu yerda o'zgartirasiz.",
      "🟢/🔴 Do'konni ochish/yopish: yopiq bo'lsa mijozlar menyuni ko'radi, lekin buyurtma bera olmaydi. «🕒 Avtomatik ish vaqti» yoqilsa — ochilish/yopilish vaqtini kiritasiz va do'kon o'sha vaqtda o'zi ochilib-yopiladi (qo'lda bosish shart emas).",
      "⏸️ Vaqtincha yopish (eng tepadagi tugma): ish vaqti bo'lsa ham, shaxsiy sabab yoki tanaffus uchun do'konni darhol yopadi — avtomatik jadvaldan ustun turadi. Mijozlar sayt va botda «Vaqtincha yopiq» deb ko'radi va buyurtma bera olmaydi. Ixtiyoriy izoh qoldirsangiz (masalan sababi yoki qachon ochilishi) mijozga ko'rsatiladi. Qaytadan ishlash uchun shu tugmani o'chiring.",
      "Buyurtmalar guruhi ID: guruhda «/id» yozib olingan raqamni kiriting — yangi buyurtmalar o'sha guruhga tushadi.",
      "«Botni ulash»: saytni serverga joylagandan keyin bir marta bosiladi (webhook va «🍲 Menyu» tugmasini sozlaydi).",
      "🧹 Buyurtmalarni tozalash (eng pastda): baza to'lib qolmasligi uchun eski buyurtmalarni sana oralig'i bo'yicha o'chirasiz. «Sanadan»–«Sanagacha» tanlab «Hisoblash» bosing — nechta o'chishi ko'rinadi. «O'chirish» faqat tugallangan va bekor qilingan buyurtmalarni o'chiradi; faol buyurtmalar saqlanadi. Amalni ortga qaytarib bo'lmaydi, shuning uchun tasdiqlash so'raladi. (Kunlik hisobotlar bazada saqlanmaydi — ularni o'chirish shart emas.)",
    ],
  },
];

function Badge({ min }: { min: Role }) {
  return (
    <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${ACCESS_STYLE[min]}`}>
      {ACCESS_LABEL[min]}
    </span>
  );
}

export default function HelpPage() {
  const role = useRole();
  const visible = SECTIONS.filter((s) => roleAtLeast(role, s.min));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold">📖 Qo&apos;llanma</h1>
        <p className="mt-1 text-sm text-muted">
          Panel va Telegram bot bilan ishlash bo&apos;yicha qisqa yo&apos;riqnoma.
          {role && <> Siz <b className="text-white">{ROLE_LABELS[role]}</b> sifatida kirgansiz — quyida sizga tegishli bo&apos;limlar ko&apos;rsatilgan.</>}
        </p>
      </div>

      {/* Rollar — kim nimaga kira oladi */}
      <Card className="space-y-3">
        <h2 className="font-bold">👥 Rollar</h2>
        <ul className="space-y-2 text-sm">
          <li className="flex gap-2">
            <Badge min="admin" />
            <span className="text-muted"><b className="text-white">Admin:</b> Buyurtmalar va Menyu.</span>
          </li>
          <li className="flex gap-2">
            <Badge min="superadmin" />
            <span className="text-muted"><b className="text-white">Super admin:</b> yuqoridagilar + Stol QR.</span>
          </li>
          <li className="flex gap-2">
            <Badge min="owner" />
            <span className="text-muted"><b className="text-white">Egasi (owner):</b> hamma narsa — Statistika, E&apos;lon, Sozlamalar.</span>
          </li>
        </ul>
      </Card>

      {/* Rolga mos bo'limlar */}
      {visible.map((s) => (
        <Card key={s.title} className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold">{s.icon} {s.title}</h2>
            <Badge min={s.min} />
          </div>
          {s.intro && <p className="text-sm text-muted">{s.intro}</p>}
          <ol className="list-inside list-decimal space-y-1.5 text-sm text-white/90 marker:text-muted">
            {s.steps.map((t, i) => (
              <li key={i} className="pl-1">{t}</li>
            ))}
          </ol>
        </Card>
      ))}

      <p className="px-1 pt-2 text-center text-xs text-muted">
        Savol bo&apos;lsa yoki biror narsa ishlamasa — do&apos;kon egasiga murojaat qiling.
      </p>
    </div>
  );
}
