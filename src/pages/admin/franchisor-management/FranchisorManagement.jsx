import FranchisorManagementHeading from "./components/FranchisorManagementHeading";
import FranchisorTable from "./components/FranchisorTable";
import FranchisorFilter from "./components/FranchisorFilter";
import { useState } from "react";
import { FRANCHISOR_STATUS, getFranchisorStatus, getFddCoverage, isDeactivatedFranchisor } from "./utils/franchisorStatus";
import { useGetAllFranchisorsQuery } from "../../../store/apis/admin/franchisor.apis";

const initialFilters = {
  restaurant: "",
  owner: "",
  status: [],
  fddStatus: "",
  accountStatus: "",
};

const includesText = (text, query) => String(text ?? "").toLowerCase().includes(query.trim().toLowerCase());

const FranchisorManagement = () => {
  const [filters, setFilters] = useState(initialFilters);
  const { data, isLoading } = useGetAllFranchisorsQuery();
  const franchisors = data?.data ?? [];

  const statuses = [...new Set(franchisors.map(getFranchisorStatus))].map((status) => ({
    value: status,
    label: FRANCHISOR_STATUS[status]?.label ?? status,
  }));

  const filteredFranchisors = franchisors.filter((franchisor) => {
    const matchRestaurant = includesText(franchisor?.restaurantName, filters.restaurant);
    const matchOwner = includesText(franchisor?.account?.fullName, filters.owner);
    const matchStatus = filters.status.length === 0 || filters.status.includes(getFranchisorStatus(franchisor));
    const matchFdd = !filters.fddStatus || filters.fddStatus === getFddCoverage(franchisor);
    const accountStatus = isDeactivatedFranchisor(franchisor) ? "deactivated" : "active";
    const matchAccount = !filters.accountStatus || filters.accountStatus === accountStatus;

    return matchRestaurant && matchOwner && matchStatus && matchFdd && matchAccount;
  });

  return (
    <>
      <section className="">
        <FranchisorManagementHeading
          heading="Franchisor Management"
          subheading="Manage your franchisors and their information"
        />
      </section>

      <section className="mt-6">
        <FranchisorFilter
          filters={filters}
          setFilters={setFilters}
          statuses={statuses}
        />
      </section>

      <FranchisorTable className="mt-5" franchisors={filteredFranchisors} isLoading={isLoading} />
    </>
  );
};

export default FranchisorManagement;
