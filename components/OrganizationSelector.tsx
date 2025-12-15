import { UserOrganization } from "@/types";
import { Building2, ChevronDown, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

interface Props {
  organizations: UserOrganization[];
  currentOrganization: UserOrganization | null;
  onSelectOrganization: (org: UserOrganization) => void;
  onCreateOrganization: () => void;
}

const OrganizationSelector: React.FC<Props> = ({
  organizations,
  currentOrganization,
  onSelectOrganization,
  onCreateOrganization,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">
          <Building2 className="w-5 h-5 text-muted-foreground" />
          <span className="font-medium text-foreground">
            {currentOrganization?.name || "Select Organization"}
          </span>
          <ChevronDown
            className={`w-4 h-4 text-gray-600 transition-transform ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent>
        {organizations.map((org) => (
          <DropdownMenuItem
            key={org.id}
            onClick={() => {
              onSelectOrganization(org);
              setIsOpen(false);
            }}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">{org.name}</div>
                <div className="text-xs text-muted-foreground capitalize">
                  {org.role}
                </div>
              </div>
            </div>
          </DropdownMenuItem>
        ))}
        <DropdownMenuItem
          onClick={() => {
            onCreateOrganization();
            setIsOpen(false);
          }}
          className="w-full flex items-center gap-2 px-3 py-2 text-primary hover:bg-primary/10 rounded-md transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span className="font-medium">Create Organization</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default OrganizationSelector;
