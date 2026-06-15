import { useCallback, useEffect, useRef, useState, CSSProperties } from 'react';
import {
  Box,
  Menu,
  Button,
  Select,
  Divider,
  Tooltip,
  SvgIcon,
  MenuItem,
  Checkbox,
  IconButton,
  Pagination,
  Typography,
  CircularProgress,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import {
  faFilter,
  faCaretDown,
  faArrowUpWideShort,
  faArrowDownWideShort,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import SettingsIcon from '@mui/icons-material/Settings';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import FilterSortAscIcon from '@mmhe/client/assets/icons/sort_filter_asc.svg';
import FilterSortDescIcon from '@mmhe/client/assets/icons/sort_filter_desc.svg';
import { COLOR } from '@mmhe/client/constants/theme';
import {
  Row,
  Props,
  Filter,
  SortModel,
  OrderByType,
  NoDataImageSource,
} from './types';
import { useEvent } from '@mmhe/client/hooks';
import { TextField } from '@mmhe/client';

export * from '@mmhe/client/components/Table/types';

const INDEX_WIDTH = 50;
const HEADER_BUTTON_BG_COLOR = COLOR.SECONDARY_BG;
const HEADER_BUTTON_SELECTED_BG_COLOR = '#EDEFFB';
const HEADER_MIN_HEIGHT = 40;
const ROW_MIN_HEIGHT = 30;
const FOOTER_MIN_HEIGHT = 40;
const TABLE_MARGIN_BOTTOM = 50;
const TABLE_DEFAULT_MIN_HEIGHT = 300;
const HEADER_COLOR = COLOR.SECONDARY_BG;
const ROW_COLOR = '#FFFFFF';
const ROW_HOVER_COLOR = '#F6F6F6';
const ROW_SELECTED_COLOR = '#EDEFFB';
const BORDER_COLOR = '#DDDDDD';
const NO_DATA_TEXT = 'No Data Found';
const MOBILE_ACTION_BREAKPOINT = 'sm';
const CELL_CLASS_NAME = 'cell';
const BORDER_WIDTH = 1;
const COLUMN_HORIZONTAL_PADDING = 10;
const ROW_ITEM_ALIGN = 'center';
const defaultPageSizeOptions = [5, 10, 20];

/** Similar to `structuredClone` */
function clone<T extends Record<string, any> | any[]>(item: T): T {
  return JSON.parse(JSON.stringify(item)) as T;
}

function renderNoDataImage(source?: NoDataImageSource) {
  let imageSrc = '';

  if (source === 'submission') {
    imageSrc = `${process.env.NEXT_PUBLIC_ORIGIN}/assets/images/no_pending_submission.png`;
  } else if (source === 'todo') {
    imageSrc = `${process.env.NEXT_PUBLIC_ORIGIN}/assets/images/no_pending_todo.png`;
  } else if (source) {
    imageSrc = source.imgSrc;
  } else {
    imageSrc = `${process.env.NEXT_PUBLIC_ORIGIN}/assets/images/illustration_no_file.png`;
  }

  return (
    <img
      src={imageSrc}
      style={{ maxWidth: `120px`, marginBottom: `10px` }}
      alt="No data found"
    />
  );
}

export default function Table<R extends Row>(props: Props<R>) {
  const theme = useTheme();
  const {
    rowCount,
    noDataText = NO_DATA_TEXT,
    loading = false,
    getActions,
    hideIndexColumn = false,
    hideColumnVisibilityMenu = false,
    hideFooter = false,
    noTopBar = false,
    noBorder = false,
    disableInnerScroll = false,
    condition,
    onConditionChange,
    pageSizeOptions = defaultPageSizeOptions,
    indexWidth = INDEX_WIDTH,
    headerButtonBgColor = HEADER_BUTTON_BG_COLOR,
    headerButtonSelectedBgColor = HEADER_BUTTON_SELECTED_BG_COLOR,
    headerMinHeight = HEADER_MIN_HEIGHT,
    rowMinHeight = ROW_MIN_HEIGHT,
    footerMinHeight = FOOTER_MIN_HEIGHT,
    tableMarginBottom = TABLE_MARGIN_BOTTOM,
    minHeight: tableMinHeight = TABLE_DEFAULT_MIN_HEIGHT,
    headerColor = HEADER_COLOR,
    rowColor = ROW_COLOR,
    rowHoverColor = ROW_HOVER_COLOR,
    rowSelectedColor = ROW_SELECTED_COLOR,
    borderColor = BORDER_COLOR,
    mobileActionBreakpoint = MOBILE_ACTION_BREAKPOINT,
    cellClassName = CELL_CLASS_NAME,
    columnHorizontalPadding = COLUMN_HORIZONTAL_PADDING,
    rowItemAligns = ROW_ITEM_ALIGN,
    borderWidth = BORDER_WIDTH,
    // enableSearch=false,
    searchInputs = {},
    onSearchInputChange = () => {},
    rowStatusColor,
    onRowClick,
    getSelectedRow,
    noDataImageSource,
    stickyColumns = [],
    isFetchingChunks = false,
    fetchingProgress,
  } = props;
  const { filters, sortModel, paginationModel } = condition;
  const { page, pageSize } = paginationModel;

  //   const [searchInputs, setSearchInputs] = useState<Record<string, string>>({});
  // const handleSearchInputChange = (columnId: string, value: string) => {
  //     setSearchInputs(prev => ({ ...prev, [columnId]: value }));
  // };
  const rows = props.rows;
  const columns = props.columns.map((col, colIndex) => ({
    ...col,
    id: col.id || `col-${colIndex}`,
  }));

  const isMobile = useMediaQuery(
    theme.breakpoints.down(mobileActionBreakpoint)
  );

  const tableRef = useRef<HTMLDivElement>(null);
  const [maxHeight, setMaxHeight] = useState(tableMinHeight);
  const [invisibleColumnIds, setInvisibleColumnIds] = useState<string[]>([]);
  const [headerFilter, setHeaderFilter] = useState<null | {
    columnId: string;
    anchorEl: HTMLElement;
  }>(null);
  const [mobileAction, setMobileAction] = useState<null | {
    rowId: string;
    anchorEl: HTMLElement;
  }>(null);
  const [columnVisibleAnchorEl, setColumnVisibleAnchorEl] =
    useState<null | HTMLElement>(null);
  const [innerSortModel, setInnerSortModel] = useState<SortModel | null>(
    sortModel ? clone(sortModel) : null
  );
  const [innerFilters, setInnerFilters] = useState<Filter[]>(() =>
    clone(filters)
  );
  const [hoveredRowId, setHoveredRowId] = useState<string | null>(null);

  const headerFilterColumn = headerFilter
    ? columns.find(col => col.id === headerFilter.columnId)
    : undefined;

  const handleToggleVisibleColumnId = (columnId: string) => () => {
    setInvisibleColumnIds(prev => {
      return prev.includes(columnId)
        ? prev.filter(colId => colId !== columnId)
        : [...prev, columnId];
    });
  };

  const handleCommit = useEvent(() => {
    function getIsFiltersChanged() {
      if (!headerFilter) return;

      const filter = filters.find(
        filter => filter.columnId === headerFilter.columnId
      );

      const innerFilter = innerFilters.find(
        filter => filter.columnId === headerFilter.columnId
      );

      if (filter === undefined && innerFilter === undefined) return false;
      if (filter === undefined && innerFilter !== undefined) return true;
      if (filter !== undefined && innerFilter === undefined) return true;

      let isFilterChanged =
        innerFilter!.values.length !== filter!.values.length;
      if (!isFilterChanged) {
        for (const value of innerFilter!.values) {
          if (!filter!.values.includes(value)) {
            isFilterChanged = true;
            break;
          }
        }
      }

      return isFilterChanged;
    }

    function getIsSortModelChanged() {
      return (
        sortModel.orderBy !== innerSortModel?.orderBy ||
        sortModel.sortBy !== innerSortModel.sortBy
      );
    }

    const isFiltersChanged = getIsFiltersChanged();
    const isSortModelChanged = getIsSortModelChanged();

    if (isFiltersChanged || isSortModelChanged) {
      onConditionChange(
        {
          filters: innerFilters,
          sortModel: innerSortModel || condition.sortModel,
          paginationModel: { page: 1, pageSize },
        },
        isFiltersChanged && isSortModelChanged
          ? ['filters', 'sortModel']
          : isFiltersChanged
          ? ['filters']
          : ['sortModel']
      );
    }

    setHeaderFilter(null);
  });

  const handleReset = (columnId: string) => () => {
    onConditionChange(
      {
        filters: condition.filters.filter(f => f.columnId !== columnId),
        sortModel,
        paginationModel: { page: 1, pageSize },
      },
      ['filters']
    );
    setHeaderFilter(null);
  };

  // restore back to props state
  const handleCloseHeaderMenu = () => {
    setInnerSortModel(sortModel || null);
    setInnerFilters(clone(filters));
    setHeaderFilter(null);
  };

  const handleFiltersChange = (columnId: string, value: string) => () => {
    let newFilters = [...innerFilters];

    const filter = newFilters.find(filter => filter.columnId === columnId);
    if (filter) {
      if (filter.values.includes(value)) {
        filter.values = filter.values.filter(val => val !== value);
      } else {
        filter.values.push(value);
      }
    } else {
      newFilters.push({ columnId, values: [value] });
    }

    newFilters = newFilters.filter(filter => filter.values.length !== 0);

    setInnerFilters(newFilters);
  };

  const handleSortModelChange =
    (columnId: string, orderBy: OrderByType) => () => {
      const newSortModel: SortModel = { sortBy: columnId, orderBy };
      setInnerSortModel(newSortModel);
      setTimeout(() => {
        handleCommit();
      }, 100);
    };

  const handleMaxHeightChange = useCallback(() => {
    if (!tableRef.current) return;
    const marginBottom = tableMarginBottom;
    const windowHeight = window.innerHeight;
    const bodyOffset = window.document.body.getBoundingClientRect().y;
    const tableOffset = tableRef.current.getBoundingClientRect().y;
    const maxHeight =
      windowHeight -
      (tableOffset - bodyOffset) -
      marginBottom -
      footerMinHeight;
    setMaxHeight(maxHeight);
  }, [tableMarginBottom]);

  // onload
  useEffect(() => {
    handleMaxHeightChange();
  }, [handleMaxHeightChange]);

  // set table maxHeight
  useEffect(() => {
    window.addEventListener('resize', handleMaxHeightChange);
    return () => window.removeEventListener('resize', handleMaxHeightChange);
  }, [handleMaxHeightChange]);

  const filteredColumns = columns.filter(
    col => !invisibleColumnIds.includes(col.id)
  );
  let rowWidth = filteredColumns.reduce((a, v) => a + v.width, indexWidth);

  if (isMobile && getActions) {
    const mobileActionWidth = 50;
    filteredColumns.push({
      id: 'mobile-action',
      headerName: '',
      width: mobileActionWidth,
      renderCell: row => {
        const actions = getActions(row).filter(a => Boolean(a));
        if (actions.length === 0) return null;

        return (
          <IconButton
            onClick={event => {
              event.stopPropagation();
              setMobileAction({ rowId: row.id, anchorEl: event.currentTarget });
            }}
          >
            <MoreVertIcon />
          </IconButton>
        );
      },
    });
    rowWidth += mobileActionWidth;
  }

  const headerFilterOptions = headerFilterColumn?.filterOptions;

  const mobileActionRow = mobileAction
    ? rows.find(row => row.id === mobileAction.rowId) || null
    : null;
  const mobileActionMenuOptions =
    getActions && mobileActionRow ? getActions(mobileActionRow) : [];

  const shouldShowFooter = !hideFooter && rowCount > 0;

  // const [styles,setStyles] = useState<any|null>(null);
  // function storestyle(style:any){
  //   setStyles(style);
  // }

  return (
    <Box>
      {/* Table */}
      <Box
        ref={tableRef}
        sx={{ overflow: 'auto' }}
        style={{
          maxHeight: disableInnerScroll ? undefined : maxHeight,
          minHeight: tableMinHeight,
          // maxWidth: `${rowWidth + 2 * borderWidth}px`,
          borderTopLeftRadius: noTopBar ? `8px` : undefined,
          borderTopRightRadius: noTopBar ? `8px` : undefined,
          borderBottomLeftRadius: !shouldShowFooter ? `8px` : undefined,
          borderBottomRightRadius: !shouldShowFooter ? `8px` : undefined,
          backgroundColor: rowColor,
          borderTop:
            noTopBar || !noBorder
              ? `${borderWidth}px solid ${borderColor}`
              : undefined,
          borderLeft: !noBorder
            ? `${borderWidth}px solid ${borderColor}`
            : undefined,
          borderRight: !noBorder
            ? `${borderWidth}px solid ${borderColor}`
            : undefined,
          borderBottom:
            !shouldShowFooter || !noBorder
              ? `${borderWidth}px solid ${borderColor}`
              : undefined,
          transition: `max-width 0.3s ease 0s`,
        }}
        // style={{ maxHeight: Math.min(maxHeight, tableMinHeight) }}
      >
        {/* Table Header */}
        <Box
          sx={{
            position: 'sticky',
            top: 0,
            display: 'flex',
            minHeight: headerMinHeight,
            zIndex: 2,
            // overflow: 'hidden',
            // width: `${rowWidth}px`,
            minWidth: `${rowWidth}px`,
          }}
        >
          {/* Column visible icon */}
          {!hideIndexColumn && (
            <Box
              style={{
                width: `${indexWidth}px`,
                overflow: `none`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: headerColor,
                flex: `0 0 ${indexWidth}px`,
              }}
              className="index"
            >
              {!hideColumnVisibilityMenu && (
                <IconButton
                  size="small"
                  color="primary"
                  onClick={event => {
                    setColumnVisibleAnchorEl(event.currentTarget);
                  }}
                >
                  <SettingsIcon sx={{ fontSize: `1rem` }} />
                </IconButton>
              )}
            </Box>
          )}

          {/* Header columns */}
          {filteredColumns.map((col, colIndex) => {
            let leftPosition = 0;
            if (stickyColumns.includes(col.headerName)) {
              // Find the index of this column in the stickyColumns array
              const stickyIndex = stickyColumns.indexOf(col.headerName);

              // Calculate the cumulative width of all previous sticky columns
              for (let i = 0; i < stickyIndex; i++) {
                const prevStickyColumn = columns.find(
                  col => col.headerName === stickyColumns[i]
                );
                leftPosition += prevStickyColumn?.width || 0;
              }
            }

            const hasFilterOptions =
              col.filterOptions && col.filterOptions.length > 0;
            const isSortable = col.sortable;
            const isButton = isSortable || hasFilterOptions;

            const hasSelectedFilters = Boolean(
              filters.find(filter => filter.columnId === col.id)?.values.length
            );
            const isSortedBy = sortModel?.sortBy === col.id;

            const isHighlighted = hasSelectedFilters || isSortedBy;

            const style: CSSProperties = {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-start',
              backgroundColor: isButton
                ? isHighlighted
                  ? headerButtonSelectedBgColor
                  : headerButtonBgColor
                : headerButtonBgColor,
              color: theme.palette.text.primary,
              overflow: `hidden`,
              width: `${indexWidth}px`,
              flex: `0 0 ${col.width}px`,
              position: stickyColumns.includes(col.headerName)
                ? 'sticky'
                : 'sticky',
              left: stickyColumns.includes(col.headerName)
                ? `${leftPosition}px`
                : 'auto',
              zIndex: stickyColumns.includes(col.headerName) ? 1 : 0,
              top: 0,
            };
            // storestyle(style);

            return isButton ? (
              <Button
                key={col.id}
                sx={{
                  borderRadius: 0,
                  minWidth: 0,
                  px: `${columnHorizontalPadding}px`,
                  '&:hover': {
                    backgroundColor: `${headerButtonSelectedBgColor}!important`,
                  },
                  display: 'block',
                }}
                style={style}
                color="primary"
                onClick={event => {
                  setHeaderFilter({
                    columnId: col.id,
                    anchorEl: event.currentTarget,
                  });
                  setInnerSortModel(sortModel || null);
                  setInnerFilters(clone(filters));
                }}
                endIcon={
                  isHighlighted ? (
                    <>
                      {isSortedBy && hasSelectedFilters ? (
                        <SvgIcon
                          fontSize="small"
                          viewBox="0 0 211 211"
                          color="primary"
                          style={{
                            fontSize: `1rem`,
                            color: theme.palette.primary.main,
                          }}
                        >
                          {sortModel.orderBy === 'ASC' ? (
                            <FilterSortAscIcon />
                          ) : (
                            <FilterSortDescIcon />
                          )}
                        </SvgIcon>
                      ) : (
                        <>
                          {!isSortedBy ? (
                            <FontAwesomeIcon
                              style={{
                                fontSize: `0.7rem`,
                                color: theme.palette.primary.main,
                              }}
                              icon={faFilter}
                            />
                          ) : (
                            <FontAwesomeIcon
                              style={{
                                fontSize: `0.7rem`,
                                color: theme.palette.primary.main,
                              }}
                              icon={
                                sortModel.orderBy === 'ASC'
                                  ? faArrowUpWideShort
                                  : faArrowDownWideShort
                              }
                            />
                          )}
                        </>
                      )}
                    </>
                  ) : (
                    <FontAwesomeIcon
                      style={{
                        fontSize: `0.8rem`,
                        color: theme.palette.primary.main,
                      }}
                      icon={faCaretDown}
                    />
                  )
                }
              >
                {col.renderHeader ? col.renderHeader() : col.headerName}
              </Button>
            ) : (
              <Box
                key={col.id}
                style={style}
                sx={{ overflow: 'hidden', px: `${columnHorizontalPadding}px` }}
              >
                {col.renderHeader ? (
                  col.renderHeader()
                ) : (
                  <Typography
                    sx={{ fontWeight: 'bold' }}
                    title={col.headerName}
                    noWrap
                  >
                    {col.headerName}
                  </Typography>
                )}
              </Box>
            );
          })}

          <Box sx={{ flex: 1, backgroundColor: headerColor }} />
        </Box>

        {/* Search Inputs Row */}
        <Box
          // style={styles}
          sx={{
            display: 'flex',
            backgroundColor: headerColor,
            position: 'sticky',
            top: headerMinHeight,
            zIndex: 2,
            minWidth: `${rowWidth}px`,
          }}
        >
          {!hideIndexColumn && (
            <Box
              sx={{
                width: `${indexWidth}px`,
                flex: `0 0 ${indexWidth}px`,
              }}
            />
          )}

          {filteredColumns.map(col => {
            let leftPosition = 0;
            if (stickyColumns.includes(col.headerName)) {
              const stickyIndex = stickyColumns.indexOf(col.headerName);
              for (let i = 0; i < stickyIndex; i++) {
                const prevStickyColumn = columns.find(
                  col => col.headerName === stickyColumns[i]
                );
                leftPosition += prevStickyColumn?.width || 0;
              }
            }
            return (
              <Box
                key={col.id}
                sx={{
                  flex: `0 0 ${col.width}px`,
                  width: `${col.width}px`,
                  px: 1,
                }}
                style={{
                  position: stickyColumns.includes(col.headerName)
                    ? 'sticky'
                    : undefined,
                  left: stickyColumns.includes(col.headerName)
                    ? `${leftPosition}px`
                    : undefined,
                  zIndex: stickyColumns.includes(col.headerName)
                    ? 1
                    : undefined,
                  backgroundColor: headerColor,
                }}
              >
                {col.enableSearch && (
                  <TextField
                    size="small"
                    variant="standard"
                    // placeholder={`Search ${col.headerName}`}
                    value={searchInputs[col.id] || ''}
                    onChange={e => onSearchInputChange(col.id, e.target.value)}
                    fullWidth
                    InputProps={{
                      disableUnderline: true,
                      style: {
                        border: `2px solid ${borderColor}`,
                        padding: '0px',
                        fontSize: '0.875rem',
                        color: theme.palette.text.primary,
                      },
                    }}
                  />
                )}
              </Box>
            );
          })}
        </Box>

        {/* Table Body */}
        <Box
          sx={{
            position: 'relative',
            // width: `${rowWidth}px`,
          }}
        >
          {/* Loading */}
          {loading && (
            <Box
              sx={{
                zIndex: 1,
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: `rgba(255,255,255,0.8)`,
              }}
            >
              <CircularProgress />
            </Box>
          )}

          {/* No data found */}
          {rows.length === 0 && (
            <Box
              sx={{
                // height: `${tableMinHeight - 1}px`,
                width: '100%',
                height: `${
                  Math.min(maxHeight, tableMinHeight) - headerMinHeight
                }px`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'column',
                borderBottom: `${borderWidth}px solid ${borderColor}`,
              }}
            >
              {renderNoDataImage(noDataImageSource)}

              <Typography>{noDataText}</Typography>
            </Box>
          )}

          {/* Content */}
          {rows.map((row, index) => {
            const actions = getActions?.(row);
            const isLast = index === rows.length - 1;

            // Determine row background color and hover logic
            const status = (row as any).status
              ? (row as any).status.toLowerCase()
              : '';
            const baseBgColor =
              typeof rowStatusColor === 'function'
                ? rowStatusColor(row)
                : row.disabled
                ? '#DDDDDD !important'
                : getSelectedRow?.(row)
                ? rowSelectedColor
                : rowColor;
            // const baseBgColor = status === 'expired'
            //   ? '#ffcccc'
            //   : status === 'alloted'
            //     ? '#ffe0b3'
            //     : rowColor;
            const hoverStyles =
              status === 'expired' || status === 'alloted'
                ? {}
                : {
                    [`&:hover .${cellClassName}`]: {
                      backgroundColor: row.disabled
                        ? '#DDDDDD !important'
                        : getSelectedRow?.(row)
                        ? rowSelectedColor
                        : `${rowHoverColor}!important`,
                    },
                  };
            return (
              <Box
                key={index}
                sx={{
                  display: 'flex',
                  position: 'relative',
                  minWidth: `${rowWidth}px`,
                  minHeight: rowMinHeight,
                  userSelect: row.disabled ? 'none' : 'inherit',
                  //   backgroundColor: row.disabled
                  //     ? '#DDDDDD !important'
                  //     : getSelectedRow?.(row)
                  //     ? rowSelectedColor
                  //     : rowColor,
                  backgroundColor: baseBgColor,
                  borderBottom: isLast ? undefined : `1px solid ${borderColor}`,
                  [theme.breakpoints.up(mobileActionBreakpoint)]: {
                    '&:hover .action-button': { visibility: 'visible' },
                  },
                  // [`&:hover .${cellClassName}`]: {
                  //   backgroundColor: row.disabled
                  //     ? '#DDDDDD !important'
                  //     : getSelectedRow?.(row)
                  //     ? rowSelectedColor
                  //     : `${rowHoverColor}!important`,
                  // },
                  cursor: row.disabled
                    ? 'not-allowed'
                    : onRowClick
                    ? 'pointer'
                    : undefined,
                  ...hoverStyles,
                }}
                onClick={
                  row.disabled
                    ? undefined
                    : onRowClick
                    ? () => onRowClick(row)
                    : undefined
                }
              >
                {/* Index */}
                {!hideIndexColumn && (
                  <Box
                    style={{
                      width: `${indexWidth}px`,
                      overflow: `hidden`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flex: `0 0 ${indexWidth}px`,
                      backgroundColor: baseBgColor,
                    }}
                    className={cellClassName}
                  >
                    <Typography>{(page - 1) * pageSize + 1 + index}</Typography>
                  </Box>
                )}

                {/* Body Columns */}
                {filteredColumns.map(col => {
                  let leftPosition = 0;
                  if (stickyColumns.includes(col.headerName)) {
                    const stickyIndex = stickyColumns.indexOf(col.headerName);

                    for (let i = 0; i < stickyIndex; i++) {
                      const prevStickyColumn = columns.find(
                        col => col.headerName === stickyColumns[i]
                      );
                      leftPosition += prevStickyColumn?.width || 0;
                    }
                  }
                  return (
                    <Box
                      key={col.id}
                      className={cellClassName}
                      sx={{ px: `${columnHorizontalPadding}px` }}
                      style={{
                        position: stickyColumns.includes(col.headerName)
                          ? 'sticky'
                          : 'sticky',
                        left: stickyColumns.includes(col.headerName)
                          ? `${leftPosition}px`
                          : 'auto',
                        zIndex: stickyColumns.includes(col.headerName)
                          ? 1
                          : 'auto',
                        backgroundColor: 'inherit',
                        display: 'flex',
                        // width: `100%`,
                        alignItems: rowItemAligns,
                        justifyContent: 'flex-start',
                        flex: `0 0 ${col.width}px`,
                        width: `${indexWidth}px`,
                        overflow: `hidden`,
                        paddingTop: rowItemAligns === 'baseline' ? '8px' : 0,
                        paddingBottom: rowItemAligns === 'baseline' ? '8px' : 0,
                        // overflow: col.renderCell ? undefined : 'hidden',
                      }}
                    >
                      {col.renderCell ? (
                        col.renderCell(row)
                      ) : (
                        <Typography title={(row as any)[col.id]} noWrap>
                          {(row as any)[col.id]}
                        </Typography>
                      )}
                    </Box>
                  );
                })}

                <Box
                  className={cellClassName}
                  sx={{
                    flex: 1,
                    backgroundColor: row.disabled
                      ? '#DDDDDD !important'
                      : getSelectedRow?.(row)
                      ? rowSelectedColor
                      : rowColor,
                  }}
                />

                {/* Action floating button */}
                {actions && actions.length > 0 && (
                  <Box
                    className="action-button"
                    sx={{
                      position: 'sticky',
                      right: 0,
                      visibility: 'hidden',
                      alignItems: 'center',
                    }}
                  >
                    <Box
                      sx={{
                        right: 0,
                        height: '100%',
                        position: 'absolute',
                        overflow: 'visible',
                        display: 'flex',
                        alignItems: 'center',
                        backgroundColor: row.disabled
                          ? '#DDDDDD !important'
                          : rowHoverColor,
                      }}
                    >
                      {actions
                        .filter(a => Boolean(a))
                        .map((action, actionIndex) => (
                          <Tooltip
                            key={actionIndex}
                            title={
                              action!.renderTooltipContent?.({
                                isHovering: row.id === hoveredRowId,
                                row,
                              }) || action!.label
                            }
                            placement="bottom-end"
                          >
                            <IconButton
                              size="small"
                              disabled={action!.disabled}
                              onClick={
                                action?.onClick
                                  ? event => {
                                      event.stopPropagation();
                                      action?.onClick?.(row);
                                    }
                                  : undefined
                              }
                              sx={{
                                mx: 0.5,
                                opacity: action!.disabled ? 0.5 : 1,
                                '&:hover': {
                                  color: t => t.palette.secondary.main,
                                },
                              }}
                              onMouseEnter={() => setHoveredRowId(row.id)}
                            >
                              {action!.icon}
                            </IconButton>
                          </Tooltip>
                        ))}
                    </Box>
                  </Box>
                )}
              </Box>
            );
          })}
        </Box>
      </Box>

      {/* Footer */}
      {shouldShowFooter && (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            minHeight: `${footerMinHeight}px`,
            // maxWidth: `${rowWidth + borderWidth * 2}px`,
            backgroundColor: rowColor,
            borderTop: `${borderWidth}px solid ${borderColor}`,
            borderLeft: noBorder
              ? undefined
              : `${borderWidth}px solid ${borderColor}`,
            borderRight: noBorder
              ? undefined
              : `${borderWidth}px solid ${borderColor}`,
            borderBottom: noBorder
              ? undefined
              : `${borderWidth}px solid ${borderColor}`,
            borderBottomLeftRadius: `8px`,
            borderBottomRightRadius: `8px`,
            transition: `max-width 0.3s ease 0s`,
          }}
        >
          {!isMobile && (
            <Box sx={{ mr: 2, display: 'flex', alignItems: 'center' }}>
              <Typography>Show</Typography>
              <Select
                value={pageSize}
                onChange={event => {
                  onConditionChange(
                    {
                      ...condition,
                      paginationModel: {
                        page: 1,
                        pageSize: Number(event.target.value),
                      },
                    },
                    ['paginationModel']
                  );
                }}
                inputProps={{ sx: { py: 0.5 } }}
                sx={{ mx: 1, py: 0 }}
              >
                {pageSizeOptions.map(option => (
                  <MenuItem
                    key={option}
                    value={option}
                    sx={{
                      fontSize: `0.9rem`,
                      lineHeight: `1`,
                      minHeight: `20px`,
                    }}
                    dense
                  >
                    {option}
                  </MenuItem>
                ))}
              </Select>
              <Typography>Per Page</Typography>
            </Box>
          )}

          <Typography>
            {`${(page - 1) * pageSize + 1}-${Math.min(
              rowCount,
              page * pageSize
            )} of ${rowCount}`}
          </Typography>

          <Pagination
            page={page}
            count={Math.ceil(rowCount / pageSize)}
            onChange={(event, page) =>
              onConditionChange(
                { ...condition, paginationModel: { page, pageSize } },
                ['paginationModel']
              )
            }
            color="primary"
            size="small"
          />

          {/* Chunk loading indicator */}
          {isFetchingChunks && (
            <Box sx={{ display: 'flex', alignItems: 'center', ml: 2 }}>
              <CircularProgress size={16} sx={{ mr: 1 }} />
              {fetchingProgress && fetchingProgress.total > 0 && (
                <Typography variant="caption" sx={{ fontSize: '0.75rem' }}>
                  Loading... ({fetchingProgress.current.toLocaleString()} /{' '}
                  {fetchingProgress.total.toLocaleString()})
                </Typography>
              )}
            </Box>
          )}
        </Box>
      )}

      {/* Column visible menu */}
      <Menu
        open={Boolean(columnVisibleAnchorEl)}
        anchorEl={columnVisibleAnchorEl}
        onClose={() => setColumnVisibleAnchorEl(null)}
      >
        <Box sx={{ px: 1 }}>
          {columns
            .filter(
              col =>
                !col.disableFromVisibleMenu &&
                Boolean(col.headerName || col.renderHeader)
            )
            .map(col => (
              <MenuItem
                key={col.id}
                dense
                onClick={handleToggleVisibleColumnId(col.id)}
                selected={!invisibleColumnIds.includes(col.id)}
                sx={{ borderRadius: `4px`, px: `4px` }}
              >
                <Checkbox
                  checked={!invisibleColumnIds.includes(col.id)}
                  size="small"
                  sx={{ p: `2px` }}
                />
                {col.renderHeader ? col.renderHeader() : col.headerName}
              </MenuItem>
            ))}
          <Box
            sx={{ width: `100%`, display: 'flex', justifyContent: 'flex-end' }}
          >
            <Button
              onClick={() => setInvisibleColumnIds([])}
              size="small"
              sx={{ textDecoration: 'underline' }}
            >
              Show all
            </Button>
          </Box>
        </Box>
      </Menu>

      {/* Column filter & sort menu */}
      {headerFilterColumn && (
        <Menu
          open={Boolean(headerFilter?.anchorEl)}
          anchorEl={headerFilter?.anchorEl}
          onClose={handleCloseHeaderMenu}
        >
          <Box sx={{ px: 1 }}>
            {headerFilterColumn.sortable && (
              <>
                <MenuItem
                  onClick={handleSortModelChange(headerFilterColumn.id, 'ASC')}
                  selected={
                    innerSortModel?.sortBy === headerFilterColumn.id &&
                    innerSortModel?.orderBy === 'ASC'
                  }
                  sx={{ borderRadius: `4px`, p: `4px` }}
                >
                  Sort Ascending
                </MenuItem>
                <MenuItem
                  onClick={handleSortModelChange(headerFilterColumn.id, 'DESC')}
                  selected={
                    innerSortModel?.sortBy === headerFilterColumn.id &&
                    innerSortModel?.orderBy === 'DESC'
                  }
                  sx={{ borderRadius: `4px`, p: `4px` }}
                >
                  Sort Descending
                </MenuItem>
              </>
            )}

            {headerFilterColumn.sortable &&
              headerFilterOptions &&
              headerFilterOptions.length > 0 && <Divider sx={{ my: 1 }} />}

            {headerFilterOptions && (
              <Box
                sx={{
                  maxHeight: `500px`,
                  overflow: 'auto',
                  transition: `all 0.3s`,
                }}
              >
                <Typography>Filter</Typography>
                {headerFilterOptions.map(option => {
                  const filter = innerFilters.find(
                    filter => filter.columnId === headerFilterColumn.id
                  );
                  const selected = Boolean(
                    filter?.values.includes(option.value)
                  );

                  return (
                    <MenuItem
                      key={option.value}
                      dense
                      onClick={handleFiltersChange(
                        headerFilterColumn.id,
                        option.value
                      )}
                      selected={selected}
                      sx={{ borderRadius: `4px`, px: `4px` }}
                    >
                      <Checkbox
                        checked={selected}
                        size="small"
                        sx={{ p: `2px` }}
                      />
                      {option.label}
                    </MenuItem>
                  );
                })}
              </Box>
            )}

            <Button
              fullWidth
              color="secondary"
              onClick={handleCommit}
              variant="contained"
              sx={{ mt: 1, py: `2px` }}
            >
              Apply
            </Button>

            {headerFilterOptions && (
              <Button
                fullWidth
                color="secondary"
                onClick={handleReset(headerFilterColumn.id)}
                sx={{ mt: 1, py: `2px` }}
              >
                Reset
              </Button>
            )}
          </Box>
        </Menu>
      )}

      {/* Mobile action menu */}
      {mobileActionRow && mobileActionMenuOptions.length > 0 && (
        <Menu
          open={Boolean(mobileAction?.anchorEl) && isMobile}
          onClose={() => setMobileAction(null)}
          anchorEl={mobileAction?.anchorEl}
        >
          {mobileActionMenuOptions
            .filter(option => Boolean(option))
            .filter(option => !option!.hideOnMobile)
            .map(option => (
              <MenuItem
                key={option!.label}
                onClick={
                  option!.onClick
                    ? () => option?.onClick?.(mobileActionRow)
                    : undefined
                }
                disabled={option!.disabled}
              >
                {option!.label}
              </MenuItem>
            ))}
        </Menu>
      )}
    </Box>
  );
}
