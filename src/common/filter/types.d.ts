
export interface UnknownErrorLog {
  id: string;
  error: {
    name: string;
    message: string;
    stack: string;
    statusCode?: number;
  };
  context: ExceptionContext;
  isInvestigationWorthy: boolean;
}