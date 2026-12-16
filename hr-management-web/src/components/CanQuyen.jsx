import { Navigate, useOutletContext } from "react-router-dom";
import { coQuyen } from "../quyen";

export default function CanQuyen({ ma, phamVi, veTrang = "/", children }) {
  const { quyen } = useOutletContext();

  if (quyen === null) return null;

  if (!coQuyen(quyen, ma, phamVi)) {
    return <Navigate to={veTrang} replace />;
  }

  return children;
}