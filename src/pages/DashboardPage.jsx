import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Pagination from "@mui/material/Pagination";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";
import { quoteService } from "../services/quoteService";
import StatCard from "../components/dashboard/StatCard";
import QuoteFilters from "../components/dashboard/QuoteFilters";
import RecentQuotesList from "../components/dashboard/RecentQuoteList";
import StatusChangeDialog from "../components/dashboard/StatusChangeDialog";
import DeleteQuoteDialog from "../components/dashboard/DeleteQuoteDialog";
import { formatMoney } from "../utils/formatData";
import { getErrorMessage } from "../utils/getErrorMessage";

const formatRevenue = (byCurrency = {}) => {
  const entries = Object.entries(byCurrency);
  if (entries.length === 0) return formatMoney(0);
  return entries.map(([currency, amount]) => formatMoney(amount, currency)).join(" · ");
};

const PAGINATION_LABELS = { first: "Première page", last: "Dernière page", next: "Page suivante", previous: "Page précédente" };
const pageAriaLabel = (type, page, selected) =>
  type === "page" ? (selected ? `Page ${page}` : `Aller à la page ${page}`) : PAGINATION_LABELS[type];

export default function DashboardPage() {
  const navigate = useNavigate();

  const [query, setQuery] = useState({ scope: "mine", status: "", q: "", page: 0 });
  const [searchInput, setSearchInput] = useState("");
  const [result, setResult] = useState(null);
  const [stats, setStats] = useState(null);
  const [reload, setReload] = useState(0);
  // One error per request: each one clears its own as soon as it succeeds again.
  const [listError, setListError] = useState(null);
  const [statsError, setStatsError] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Debounce the search box; a new search always goes back to the first page.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery((c) => (c.q === searchInput.trim() ? c : { ...c, q: searchInput.trim(), page: 0 }));
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let ignore = false;
    quoteService
      .search(query)
      .then((res) => {
        if (ignore) return;
        setListError(null);
        // e.g. the last quote of the last page was deleted
        if (res.content.length === 0 && query.page > 0) {
          setQuery((c) => ({ ...c, page: Math.max(0, res.totalPages - 1) }));
          return;
        }
        setResult(res);
      })
      .catch((err) => !ignore && setListError(getErrorMessage(err)));
    return () => { ignore = true; };
  }, [query, reload]);

  // Stat cards always describe the whole agency, whatever the list filters.
  useEffect(() => {
    let ignore = false;
    quoteService
      .getStats("all")
      .then((res) => {
        if (ignore) return;
        setStats(res);
        setStatsError(null);
      })
      .catch((err) => {
        if (!ignore) setStatsError(getErrorMessage(err));
      });
    return () => {
      ignore = true;
    };
  }, [reload]);

  const applyFilter = (patch) => setQuery((c) => ({ ...c, ...patch, page: 0 }));
  const resetFilters = () => {
    setSearchInput("");
    applyFilter({ q: "", status: "" });
  };
  const refresh = () => setReload((n) => n + 1);

  const error = listError ?? statsError;
  const errorAlert = error && (
    <Alert severity="error" sx={{ mb: 3 }} action={<Button color="inherit" size="small" onClick={refresh}>Réessayer</Button>}>
      {error}
    </Alert>
  );
  if (!result || !stats) return errorAlert ? <Box sx={{ p: 3 }}>{errorAlert}</Box> : <Box sx={{ display: "flex", justifyContent: "center", mt: 8 }}><CircularProgress aria-label="Chargement" /></Box>;

  const hasFilters = Boolean(query.q || query.status);

  return (
    <Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
        <Typography variant="h1" color="text.primary">Tableau de bord</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate("/quotes/new")}>
          Nouveau devis
        </Button>
      </Box>

      {errorAlert}

      <Box sx={{ display: "flex", gap: 2, mb: 3, mt: 1, flexWrap: "wrap" }}>
        <StatCard title="Total devis" value={stats.total} />
        <StatCard title="En attente" value={stats.countByStatus?.PENDING ?? 0} color="warning.main" />
        {/* A paid quote was signed. */}
        <StatCard title="Signés" value={(stats.countByStatus?.SIGNED ?? 0) + (stats.countByStatus?.PAID ?? 0)} color="success.main" />
        <StatCard title="CA total" value={formatRevenue(stats.revenueByCurrency)} />
      </Box>

      <RecentQuotesList
        quotes={result.content}
        scope={query.scope}
        onScopeChange={(scope) => applyFilter({ scope })}
        noQuoteYet={stats.total === 0 && !hasFilters}
        filters={
          <QuoteFilters
            search={searchInput}
            onSearchChange={setSearchInput}
            status={query.status}
            onStatusChange={(status) => applyFilter({ status })}
          />
        }
        pagination={
          result.totalPages > 1 && (
            <Box sx={{ display: "flex", justifyContent: "center", py: 2 }}>
              <Pagination
                count={result.totalPages}
                page={query.page + 1}
                onChange={(_, p) => setQuery((c) => ({ ...c, page: p - 1 }))}
                getItemAriaLabel={pageAriaLabel}
              />
            </Box>
          )
        }
        onStatusChange={setStatusTarget}
        onView={(id) => navigate(`/quotes/${id}/preview`)}
        onEdit={(id) => navigate(`/quotes/${id}/edit`)}
        onDelete={setDeleteTarget}
        onAddNew={() => navigate("/quotes/new")}
        onResetFilters={hasFilters ? resetFilters : undefined}
      />

      <StatusChangeDialog
        quote={statusTarget}
        onChanged={() => {
          refresh();
          setStatusTarget(null);
        }}
        onClose={() => setStatusTarget(null)}
      />

      <DeleteQuoteDialog
        quoteId={deleteTarget}
        onDeleted={() => {
          refresh();
          setDeleteTarget(null);
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </Box>
  );
}
