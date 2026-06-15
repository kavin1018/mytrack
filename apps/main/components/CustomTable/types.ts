import type { Breakpoint } from '@mui/material';

export type NoDataImageSource = 'submission' | 'todo' | { imgSrc: string };
export type OrderByType = 'ASC' | 'DESC';
export type Filter = { columnId: string; values: string[] };
export type SortModel = { sortBy: string; orderBy: OrderByType };
export type PaginationModel = {
  /** value starts with `1` */
  page: number;
  pageSize: number;
};

export type Row = { id: string; disabled?: boolean };

export type Column<R extends Row> = {
  id?: string;
  headerName: string;
  renderHeader?: () => React.ReactNode;
  /** Default is false */
  disableFromVisibleMenu?: boolean;
  width: number;
  enableSearch?: boolean;
  sortable?: boolean;
  filterOptions?: { label: string; value: string }[];
  renderCell?: (row: R) => React.ReactNode;
};

export type Condition = {
  filters: Filter[];
  /** This one currently not being used */
  keyword?: string;
  sortModel: SortModel;
  paginationModel: PaginationModel;
};

export type Props<R extends Row> = {
  stickyColumns?: string[];
  rows: R[];
  columns: Column<R>[];
  rowCount: number;
  loading?: boolean;
  condition: Condition;
  onConditionChange: (
    condition: Condition,
    /** The fields that trigger change callback */
    triggers: (keyof Condition)[]
  ) => any;
  pageSizeOptions?: number[];
  minHeight?: number;
  getActions?: (row: R) => (
    | {
        icon: React.ReactNode;
        label: string;
        onClick?: (row: R) => any;
        disabled?: boolean;
        /** Custom tooltip content renderer, label will be rendered by default */
        renderTooltipContent?: (params: {
          row: R;
          isHovering: boolean;
        }) => React.ReactNode;
        hideOnMobile?: boolean;
      }
    | undefined
  )[];
  hideIndexColumn?: boolean;
  hideColumnVisibilityMenu?: boolean;
  hideFooter?: boolean;
  noTopBar?: boolean;
  noBorder?: boolean;
  disableInnerScroll?: boolean;
  indexWidth?: number;
  headerButtonBgColor?: string;
  headerButtonSelectedBgColor?: string;
  headerMinHeight?: number;
  rowMinHeight?: number;
  footerMinHeight?: number;
  tableMarginBottom?: number;
  headerColor?: string;
  rowColor?: string;
  rowHoverColor?: string;
  rowSelectedColor?: string;
  rowStatusColor?: string | ((row: R) => string);
  borderColor?: string;
  noDataText?: string;
  noDataImageSource?: NoDataImageSource;
  mobileActionBreakpoint?: Breakpoint;
  cellClassName?: string;
  columnHorizontalPadding?: number;
  borderWidth?: number;
  rowItemAligns?: string;
  // enableSearch?: boolean;
  searchInputs?: Record<string, string>;
  onSearchInputChange?: (columnId: string, value: string) => void;
  // setSearchInputs?: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  onRowClick?: (row: R) => any;
  getSelectedRow?: (row: R) => boolean;
  isFetchingChunks?: boolean;
  fetchingProgress?: { current: number; total: number };
};
