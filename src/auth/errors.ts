const MESSAGES: [RegExp, string][] = [
  [/invalid login credentials/i, "Имэйл эсвэл нууц үг буруу байна."],
  [/email not confirmed|email_not_verified/i, "Имэйлээ баталгаажуулна уу. Илгээсэн холбоос дээр дарна."],
  [/already registered/i, "Энэ имэйл бүртгэлтэй байна. Нэвтэрнэ үү."],
  [/password should|weak password/i, "Нууц үг хэт энгийн байна. Илүү урт, холимог нууц үг сонгоно уу."],
  [/different from the old/i, "Шинэ нууц үг хуучнаасаа өөр байх ёстой."],
  [/rate limit|rate_limited|only request this/i, "Хэт олон удаа оролдлоо. Түр хүлээгээд дахин оролдоно уу."],
  [/last_owner/, "Байгууллагад дор хаяж нэг эзэмшигч үлдэх ёстой."],
  [/already_member/, "Энэ имэйлтэй хүн аль хэдийн гишүүн байна."],
  [/already_invited/, "Энэ имэйл рүү хүчинтэй урилга байна. Дахин урих бол эхлээд цуцална уу."],
  [/invalid_email/, "Имэйл хаяг буруу байна."],
  [/invalid_invitation/, "Урилга хүчингүй, хугацаа дууссан эсвэл өөр имэйлд зориулагдсан байна."],
  [/not_allowed|row-level security|permission denied/i, "Танд энэ үйлдлийг хийх эрх алга."],
  [/failed to fetch|network/i, "Сервертэй холбогдож чадсангүй. Сүлжээгээ шалгана уу."],
];

/** Серверийн алдааг хэрэглэгчид ойлгомжтой болгоно. Дотоод дэлгэрэнгүйг харуулахгүй. */
export function errorText(e: unknown): string {
  const raw = e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : String(e);
  return MESSAGES.find(([re]) => re.test(raw))?.[1] ?? "Алдаа гарлаа. Дахин оролдоно уу.";
}
