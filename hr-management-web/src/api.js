const DIA_CHI = "http://localhost:3000";
export default async function goiApi(duongDan, tuyChon) {
  const res = await fetch(DIA_CHI + duongDan, {
    ...tuyChon,
    credentials: "include",
  });
  if (res.status === 401 && window.location.pathname !== "/Login") {
    window.location.href = "/Login";
  }

  return res;
}
