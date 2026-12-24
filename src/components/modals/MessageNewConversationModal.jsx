import { useState } from "react";
import { Search, X } from "lucide-react";
import Avatar from "../shared/Avatar";
import Input from "../shared/Input";
import Select from "../shared/Select";
import SegmentedControl from "../shared/SegmentedControl";
import { useGetAllFranchisorsQuery } from "../../store/apis/admin/franchisor.apis";
import { USER_ROLES, USER_STATUSES } from "../../configs/constants";

// tab order and wording
const TABS = [
  { role: USER_ROLES.ADMIN, label: "Admins" },
  { role: USER_ROLES.FRANCHISOR, label: "Franchisors" },
  { role: USER_ROLES.USER, label: "Franchisees" },
];

const ACTIVE_TAB = "bg-orange-50 text-primary";

// how an account status reads
const ACCOUNT_STATUS = {
  [USER_STATUSES.ACTIVE]: { label: "Active", color: "#16A34A", bg: "#F0FDF4" },
  [USER_STATUSES.INACTIVE]: { label: "Inactive", color: "#6B7280", bg: "#F3F4F6" },
};

// franchisor moderators sit with franchisors
const tabOf = (contact) => (contact?.role === USER_ROLES.MODERATOR ? USER_ROLES.FRANCHISOR : contact?.role);

// one admin reads admin, not admins
const headingFor = (group, count) => (count === 1 ? group : `${group}s`);

// accounts grouped by their role
const groupContacts = (contacts) =>
  contacts.reduce((groups, contact) => {
    const group = contact?.role ?? "contact";
    return { ...groups, [group]: [...(groups[group] ?? []), contact] };
  }, {});

const matchesSearch = (contact, query) =>
  !query ||
  [contact?.fullName, contact?.email, contact?.restaurantName].some((value) =>
    String(value ?? "")
      .toLowerCase()
      .includes(query),
  );

const ContactRow = ({ contact, onSelect }) => (
  <button
    type="button"
    onClick={() => onSelect?.(contact)}
    className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-muted"
  >
    <Avatar src={contact?.image?.url} name={contact?.fullName} size={36} rounded="rounded-full" />

    <div className="min-w-0 flex-1">
      <p className="truncate text-sm font-medium text-tertiary">
        {contact?.fullName}
      </p>
      <div className="flex items-center justify-between gap-4">
        <p className="min-w-0 truncate text-xs text-muted">{contact?.email}</p>
        <p className="shrink-0 whitespace-nowrap text-xs text-muted">{contact?.restaurantName}</p>
      </div>
    </div>
  </button>
);

const MessageNewConversationModal = ({ isOpen, onClose, contacts = [], onSelect }) => {
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("");
  const [franchisorId, setFranchisorId] = useState("");

  const countOf = (role) => contacts.filter((contact) => tabOf(contact) === role).length;
  const tabs = TABS.filter(({ role }) => countOf(role) > 0);

  // admins and franchisors reach franchisees
  const hasTabs = countOf(USER_ROLES.USER) > 0 && tabs.length > 1;
  const activeTab = tab || tabs[0]?.role;
  const isAdminView = hasTabs && countOf(USER_ROLES.FRANCHISOR) > 0;
  const { data: franchisorData } = useGetAllFranchisorsQuery(undefined, { skip: !isOpen || !isAdminView });

  if (!isOpen) return null;

  const query = search.trim().toLowerCase();

  // every signed up franchisor
  const franchisorOptions = (franchisorData?.data ?? [])
    .filter((franchisor) => franchisor?.account?.status !== USER_STATUSES.INVITED)
    .map((franchisor) => ({
      value: franchisor?.account?._id,
      label: franchisor?.account?.fullName,
      description: franchisor?.account?.email,
      status: ACCOUNT_STATUS[franchisor?.account?.status] ?? ACCOUNT_STATUS[USER_STATUSES.INACTIVE],
    }));

  const tabContacts = contacts.filter(
    (contact) =>
      tabOf(contact) === activeTab &&
      matchesSearch(contact, query) &&
      (activeTab !== USER_ROLES.USER || !franchisorId || contact?.franchisor === franchisorId),
  );
  const groups = Object.entries(groupContacts(contacts.filter((contact) => matchesSearch(contact, query))));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <article className="flex h-[80vh] max-h-160 w-full max-w-110 flex-col rounded-2xl bg-white p-6 shadow-xl">
        {/* Header */}
        <header className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-tertiary">New Conversation</h2>
            <p className="mt-1 text-sm text-muted">Pick who you want to message.</p>
          </div>

          <button
            aria-label="Close dialog"
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-full p-1 text-gray-500 hover:bg-gray-100"
          >
            <X size={20} />
          </button>
        </header>

        {/* Role tabs */}
        {hasTabs && (
          <SegmentedControl
            className="mb-3"
            value={activeTab}
            onChange={setTab}
            options={tabs.map(({ role, label }) => ({
              value: role,
              label: `${label} (${countOf(role)})`,
              activeClassName: ACTIVE_TAB,
            }))}
          />
        )}

        <Input
          name="contactSearch"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={
            hasTabs
              ? `Search ${TABS.find(({ role }) => role === activeTab)?.label.toLowerCase()}`
              : "Search by name, email or restaurant"
          }
          icon={<Search size={16} />}
        />

        {/* Users of one franchisor */}
        {isAdminView && activeTab === USER_ROLES.USER && (
          <Select
            className="mt-3"
            name="franchisorId"
            value={franchisorId}
            onChange={(event) => setFranchisorId(event.target.value)}
            options={franchisorOptions}
            placeholder="All Franchisors"
            searchable
            clearable
          />
        )}

        {/* People */}
        <section className="mt-4 min-h-0 flex-1 overflow-y-auto">
          {hasTabs ? (
            tabContacts.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted">No one found</p>
            ) : (
              tabContacts.map((contact) => <ContactRow key={contact._id} contact={contact} onSelect={onSelect} />)
            )
          ) : groups.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">No one found</p>
          ) : (
            groups.map(([group, people]) => (
              <div key={group} className="mb-3">
                <p className="mb-1 px-1 text-xs font-semibold uppercase tracking-wide text-secondary">
                  {headingFor(group, people.length)}
                </p>

                {people.map((contact) => (
                  <ContactRow key={contact._id} contact={contact} onSelect={onSelect} />
                ))}
              </div>
            ))
          )}
        </section>
      </article>
    </div>
  );
};

export default MessageNewConversationModal;
