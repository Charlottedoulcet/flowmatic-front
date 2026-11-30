import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";
import GroupOutlinedIcon from "@mui/icons-material/GroupOutlined";
import EmptyState from "../shared/EmptyState";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";

const SELF_DELETE = "Vous ne pouvez pas supprimer votre propre compte";

function formatRole(roles) {
  const labels = [];
  if (roles?.includes("ROLE_ADMIN")) labels.push("Admin");
  if (roles?.includes("ROLE_EMPLOYEE")) labels.push("Employé");
  return labels.join(", ") || "—";
}

export default function EmployeeTable({ employees, currentUserId, onAdd, onEdit, onDelete }) {
  if (employees.length === 0) {
    return (
      <Paper sx={{ borderRadius: 2 }}>
        <EmptyState
          icon={GroupOutlinedIcon}
          title="Aucun employé pour le moment"
          description="Invitez vos collègues pour qu'ils puissent créer et suivre des devis."
          action={{ label: "Ajouter un employé", startIcon: <AddIcon />, onClick: onAdd }}
        />
      </Paper>
    );
  }

  return (
    <Paper sx={{ borderRadius: 2 }}>
      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Prénom</TableCell>
              <TableCell>Nom</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Rôle</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {employees.map((employee) => (
              <TableRow key={employee.id} hover>
                <TableCell>{employee.firstName}</TableCell>
                <TableCell>{employee.lastName}</TableCell>
                <TableCell>{employee.email}</TableCell>
                <TableCell>{formatRole(employee.roles)}</TableCell>
                <TableCell align="right">
                  <Tooltip title="Modifier">
                    <IconButton size="small" onClick={() => onEdit(employee)}>
                      <EditIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title={employee.id === currentUserId ? SELF_DELETE : "Supprimer"}>
                    {/* span: a disabled button does not fire the events the tooltip needs */}
                    <span>
                      <IconButton
                        size="small"
                        color="error"
                        disabled={employee.id === currentUserId}
                        aria-label={employee.id === currentUserId ? SELF_DELETE : "Supprimer"}
                        onClick={() => onDelete(employee.id)}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </span>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
}
