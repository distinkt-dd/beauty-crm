export type TClient = {
  clientPhone: string;
  clientName: string;
  clientEmail: string | null;
  visitsCount: number;
  lastVisitDate: string;
  lastVisitTime: string;
  firstVisitDate: string;
  totalSpent: number;
  lastServiceName: string;
  lastMasterName: string;
  masterNames: string[];
};
