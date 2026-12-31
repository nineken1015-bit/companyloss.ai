import { Empty } from "../../components/ui";
import { navigate } from "../../lib/router";
import { orgApi } from "../../org/api";
import { fromReportData } from "../../org/reportData";
import { ReportView } from "../Report";
import { ErrorText, Spinner, useLoad } from "./shared";

export function CloudReport({ id }: { id: string }) {
  const res = useLoad(async () => ({ row: await orgApi.report(id) }), [id]);
  if (res.error) return <ErrorText>{res.error}</ErrorText>;
  if (!res.data) return <Spinner />;
  const analysis = res.data.row && fromReportData(id, res.data.row.data);
  if (!analysis) return <Empty title="Тайлан нээгдсэнгүй" text="Тайлан устсан, танд эрх алга эсвэл өгөгдөл нь эвдэрсэн байна."
    action={<button type="button" className="btn-primary" onClick={() => navigate("account")}>Миний самбар</button>} />;
  return <ReportView analysis={analysis} title="Хадгалсан тайлан" sub="Бүртгэлийн сангаас уншсан тайлан."
    actions={<button type="button" className="btn-secondary" onClick={() => history.back()}>Буцах</button>} />;
}
