import { useEffect } from 'react';
import { useRouter } from 'next/router';
import DownloadIcon from '@mui/icons-material/Download';
import {
  useDebouncedEffect,
  useDebouncedValue,
  useMergedState,
} from '@mmhe/client';
import type {
  Condition,
  Row as TableRow,
  Props as TableProps,
  Column as TableColumn,
} from './types';
import * as csvUtils from '@mmhe/client/components/Table/csv';
// import * as csvUtils from './csv';
import { IconButton, Tooltip } from '@mui/material';
import {
  exportExcel,
  exportPDF,
  Header,
} from '@mmhe/client/components/Table/download';
import TableComponent from './index';
import dayjs from 'dayjs';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

type FilterValue = string | { label: string; value: string };

type Col<Row extends TableRow> = Omit<
  TableColumn<Row>,
  'sortable' | 'filterOptions'
> & {
  getFilterValue?: (row: Row) => FilterValue | FilterValue[];
  getSortValue?: (row: Row) => string | number | Date;
  getSearchValue?: (row: Row) => string;
  getDownloadData?: (row: Row) => string | number | null;
};

type Props<Row extends TableRow> = {
  keyword?: string;
  rows: Row[];
  columns: (Col<Row> | undefined)[];
  dependencies?: (string | number | null)[];
  initialCondition?: Partial<Condition>;
  tableProps?: Omit<
    TableProps<Row>,
    'rows' | 'columns' | 'rowCount' | 'condition' | 'onConditionChange'
  >;
  /** Default is false */
  storeConditionInQuery?: boolean;
};

type ExportFormat = 'pdf' | 'excel';

type ExportOptions = {
  headers?: (Header | undefined)[];
  additionalTables?: {
    title?: string;
    columns: string[];
    rows: (string | number | null)[][];
    footers?: (string | number | null)[][];
  }[];
  /** Apply to both formats when format specific arrays are not provided */
  columnIds?: string[];
  /** Only for PDF exports */
  pdfColumnIds?: string[];
  /** Only for Excel exports */
  excelColumnIds?: string[];
  /** When true, open pdf result in a new tab instead of direct download */
  pdfOpenInNewTab?: boolean;
};

type PdfExportParams = {
  columns: string[];
  rows: (string | number | null)[][];
  filename: string;
  headers?: (Header | undefined)[];
  additionalTables?: ExportOptions['additionalTables'];
  orientation?: 'portrait' | 'landscape';
};

const basePdfHeaders: Header[] = [
  {
    title: 'MALAYSIA MARINE AND HEAVY ENGINEERING SDN BHD',
    fontSize: 10,
  },
];

const createPdfDocument = ({
  columns,
  rows,
  filename,
  headers: customHeaders,
  additionalTables = [],
  orientation = 'landscape',
}: PdfExportParams) => {
  const doc = new jsPDF(orientation, 'pt', 'a4');

  const printedAt = new Date();
  const titleOffset = 3;
  const basicMargin = 20;
  const defaultFontSize = 8;
  const initialPaddingTop = 20;
  const baseTitleFontSize = 10;

  const headers = [
    ...basePdfHeaders,
    ...(customHeaders || [])
      .filter(h => Boolean(h))
      .filter(h => (h as Header).fontSize !== 0),
  ] as Header[];

  const marginTop =
    (headers.length > 0
      ? headers.reduce(
        (a, v) => a + (v.fontSize || baseTitleFontSize) + titleOffset,
        initialPaddingTop
      )
      : basicMargin) +
    basicMargin / 2;

  autoTable(doc, {
    head: [columns],
    body: rows,
    margin: {
      top: marginTop,
      left: basicMargin,
      right: basicMargin,
      bottom: basicMargin,
    },
    styles: { fontSize: defaultFontSize },
    bodyStyles: { fontSize: defaultFontSize },
  });

  for (const additionalTable of additionalTables) {
    if (additionalTable.title) {
      doc.setFontSize(baseTitleFontSize);
      doc.text(
        additionalTable.title,
        basicMargin,
        ((doc as any)?.lastAutoTable?.finalY || 0) + 15
      );
    }

    autoTable(doc, {
      head: [additionalTable.columns],
      body: additionalTable.rows,
      margin: {
        top: marginTop + 20,
        left: basicMargin,
        right: basicMargin,
        bottom: basicMargin,
      },
      styles: { fontSize: defaultFontSize },
      bodyStyles: { fontSize: defaultFontSize },
    });
  }

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    let paddingTop = initialPaddingTop;
    doc.setPage(i);

    const pageSize = doc.internal.pageSize;
    const pageWidth = pageSize.width ? pageSize.width : pageSize.getWidth();
    const pageHeight = pageSize.height ? pageSize.height : pageSize.getHeight();

    for (const header of headers) {
      doc.setFontSize(header.fontSize || baseTitleFontSize);
      if (header.align === 'left') {
        doc.text(header.title, basicMargin, paddingTop, {
          baseline: 'top',
          align: 'left',
        });
      } else if (header.align === 'right') {
        doc.text(header.title, pageWidth - basicMargin, paddingTop, {
          baseline: 'top',
          align: 'right',
        });
      } else {
        doc.text(header.title, pageWidth / 2, paddingTop, {
          baseline: 'top',
          align: 'center',
        });
      }
      paddingTop += (header.fontSize || baseTitleFontSize) + titleOffset;
    }

    doc.setFontSize(8);
    const footer = `Page ${i} of ${pageCount}`;
    doc.text(
      footer,
      pageWidth / 2 - doc.getTextWidth(footer) / 2,
      pageHeight - 15,
      { baseline: 'bottom' }
    );

    doc.text(
      dayjs(printedAt).format('DD MMM YYYY / hh:mm:ss A'),
      pageWidth - 15,
      pageHeight - 15,
      { baseline: 'bottom', align: 'right' }
    );
  }

  return doc;
};

const openPdfInNewTab = (params: PdfExportParams) => {
  if (typeof window === 'undefined') {
    createPdfDocument(params).save(`${params.filename}.pdf`);
    return;
  }

  const doc = createPdfDocument(params);
  const blob = doc.output('blob');
  const blobUrl = URL.createObjectURL(blob);
  const newWindow = window.open(blobUrl, '_blank');

  if (!newWindow) {
    doc.save(`${params.filename}.pdf`);
    URL.revokeObjectURL(blobUrl);
    return;
  }

  setTimeout(() => {
    URL.revokeObjectURL(blobUrl);
  }, 60 * 1000);
};

const KEY_SPLITTER = '!!';
const VALUE_SPLITTER = '==!';
const FILTER_SPLITTER = '!==';

function stringifyFilters(filters: Condition['filters']) {
  return filters
    .map(filter => {
      if (filter.values.length === 0) return '';

      return [
        filter.columnId,
        filter.values.filter(f => Boolean(f)).join(VALUE_SPLITTER),
      ].join(KEY_SPLITTER);
    })
    .filter(f => Boolean(f))
    .join(FILTER_SPLITTER);
}

function parseStringifiedFilters(stringifiedFilters: string) {
  const filters = (stringifiedFilters || '')
    .split(FILTER_SPLITTER)
    .filter(f => Boolean(f))
    .map(filter => {
      const [columnId, values] = filter.split(KEY_SPLITTER);
      return {
        columnId: columnId || '',
        values: (values || '').split(VALUE_SPLITTER).filter(f => Boolean(f)),
      };
    })
    .filter(f => {
      if (!f.columnId) return false;
      if (f.values.length === 0) return false;
      return true;
    });

  return filters;
}

export function useClientTable<Row extends TableRow>(props: Props<Row>) {
  const router = useRouter();
  const {
    initialCondition,
    dependencies = [],
    storeConditionInQuery = false,
  } = props;

  const propsColumns = props.columns.filter(col => Boolean(col)) as Col<Row>[];

  const keyword = useDebouncedValue((props.keyword || '').trim(), 400);

  const [condition, setCondition, resetCondition] = useMergedState<Condition>(
    storeConditionInQuery
      ? {
        filters: parseStringifiedFilters(
          (router.query.stringifiedFilter as string) || ''
        ),
        sortModel: {
          orderBy:
            (router.query.orderBy as any) ||
            initialCondition?.sortModel?.orderBy ||
            'ASC',
          sortBy:
            (router.query.sortBy as any) ||
            initialCondition?.sortModel?.sortBy ||
            propsColumns[0]?.id ||
            '',
        },
        paginationModel: {
          page:
            Number(router.query.page) ||
            initialCondition?.paginationModel?.page ||
            1,
          pageSize:
            Number(router.query.pageSize) ||
            initialCondition?.paginationModel?.pageSize ||
            100,
        },
      }
      : {
        filters: initialCondition?.filters || [],
        sortModel: initialCondition?.sortModel || {
          orderBy: 'ASC',
          sortBy: propsColumns[0]?.id || '',
        },
        paginationModel: initialCondition?.paginationModel || {
          page: 1,
          pageSize: 10,
        },
      }
  );

  useDebouncedEffect(
    () => {
      setCondition({
        filters: initialCondition?.filters || [],
        sortModel: initialCondition?.sortModel || {
          orderBy: 'ASC',
          sortBy: propsColumns[0]?.id || '',
        },
        paginationModel: initialCondition?.paginationModel || {
          page: 1,
          pageSize: initialCondition?.paginationModel?.pageSize || 10,
        },
      });
    },
    dependencies,
    { ignoreOnMount: true, delay: 100 }
  );

  const { sortBy, orderBy } = condition.sortModel;
  const { page, pageSize } = condition.paginationModel;
  const stringifiedFilter = stringifyFilters(condition.filters);

  useDebouncedEffect(
    () => {
      if (!storeConditionInQuery) return;

      router.push(
        {
          pathname: router.pathname,
          query: {
            ...router.query,
            sortBy: sortBy || undefined,
            orderBy: orderBy || undefined,
            page: page || undefined,
            pageSize: pageSize || undefined,
            stringifiedFilter: stringifiedFilter || undefined,
            keyword: keyword || undefined,
          },
        },
        undefined,
        { shallow: true }
      );
    },
    [
      storeConditionInQuery,
      sortBy,
      orderBy,
      page,
      pageSize,
      stringifiedFilter,
      keyword,
    ],
    { ignoreOnMount: true, delay: 100 }
  );

  // tmp fix not navigate to page 1 on keyword change
  useDebouncedEffect(
    () => {
      setCondition({ paginationModel: { page: 1, pageSize } });
    },
    [keyword],
    { ignoreOnMount: true }
  );

  const columns = propsColumns.map((col, colIndex) => {
    const { getSortValue, getFilterValue, getSearchValue, ...others } = col;

    type FilterOption = NonNullable<TableColumn<Row>['filterOptions']>[number];

    let filterOptions:
      | (FilterOption & { sortValue: string | number | Date })[]
      | undefined;

    if (getFilterValue) {
      for (const row of props.rows) {
        const value = getFilterValue(row);

        const values = Array.isArray(value) ? value : [value];

        for (const value of values) {
          const parsedValue =
            typeof value === 'string' ? { label: value, value } : value;

          if (!parsedValue.value || parsedValue.value.toString().trim() === '') {
            continue;
          }
          if (filterOptions) {
            if (
              !filterOptions.find(option => option.value === parsedValue.value)
            ) {
              filterOptions.push({
                ...parsedValue,
                sortValue: getSortValue?.(row) ?? parsedValue.label,
              });
            }
          } else {
            filterOptions = [
              {
                ...parsedValue,
                sortValue: getSortValue?.(row) ?? parsedValue.label,
              },
            ];
          }
        }
      }
    }

    if (filterOptions) {
      filterOptions = filterOptions.sort((a, b) => {
        if (a.sortValue > b.sortValue) return 1;
        if (a.sortValue < b.sortValue) return -1;
        return 0;
      });
    }

    return {
      ...others,
      _getSortValue: getSortValue,
      _getFilterValue: getFilterValue,
      _getSearchValue: getSearchValue,
      id: col.id || `col-${colIndex}`,
      sortable: Boolean(col.getSortValue),
      filterOptions,
    };
  }) satisfies TableColumn<Row>[];

  let rows = props.rows;

  // filter
  rows = rows.filter(row => {
    for (const filter of condition.filters) {
      const column = columns.find(col => col.id === filter.columnId);
      if (!column) continue;
      if (!column._getFilterValue) continue;

      const v = column._getFilterValue(row);
      const values = Array.isArray(v) ? v : [v];

      const foundValue = values.find(v => {
        const value = typeof v === 'string' ? v : v.value;
        return filter.values.includes(value);
      });

      if (!foundValue) {
        return false;
      }
    }

    return true;
  });

  if (keyword) {
    const k = keyword.toUpperCase();
    rows = rows.filter(row => {
      for (const column of columns) {
        if (!column._getSearchValue) continue;
        const searchedValue = column._getSearchValue(row).toUpperCase();
        if (searchedValue.includes(k)) return true;
      }

      return false;
    });
  }

  // sorting
  const getSortValue = propsColumns.find(
    col => col.id === condition.sortModel.sortBy
  )?.getSortValue;
  if (getSortValue) {
    rows = rows.sort((a, b) => {
      const aValue = getSortValue(a);
      const bValue = getSortValue(b);

      let sortValue = 0;

      if (aValue > bValue) {
        sortValue = 1;
      } else if (aValue < bValue) {
        sortValue = -1;
      }

      return condition.sortModel.orderBy === 'ASC' ? sortValue : -1 * sortValue;
    });
  }

  const rowCount = rows.length;

  const allRows = [...rows];

  // pagination
  rows = rows.slice(
    (condition.paginationModel.page - 1) * condition.paginationModel.pageSize,
    condition.paginationModel.page * condition.paginationModel.pageSize
  );

  const onConditionChange = setCondition;

  const tableProps = {
    pageSizeOptions: [10, 50, 100],
    ...props.tableProps,
    rows,
    columns,
    rowCount,
    condition,
    onConditionChange,
  } satisfies TableProps<Row>;

  const getColumnSelection = (
    format: ExportFormat,
    opts?: ExportOptions
  ): {
    tableColumns: TableColumn<Row>[];
    dataColumns: Col<Row>[];
  } => {
    const formatSpecificIds =
      format === 'pdf'
        ? opts?.pdfColumnIds
        : format === 'excel'
          ? opts?.excelColumnIds
          : undefined;

    const ids =
      (formatSpecificIds && formatSpecificIds.length > 0
        ? formatSpecificIds
        : undefined) ||
      (opts?.columnIds && opts.columnIds.length > 0
        ? opts.columnIds
        : undefined);

    if (!ids) {
      return {
        tableColumns: tableProps.columns,
        dataColumns: props.columns.filter((col): col is Col<Row> =>
          Boolean(col)
        ),
      };
    }

    const idSet = new Set(ids);
    return {
      tableColumns: tableProps.columns.filter(col => {
        if (!col.id) return false;
        return idSet.has(col.id);
      }),
      dataColumns: props.columns.filter((col): col is Col<Row> => {
        if (!col || !col.id) return false;
        return idSet.has(col.id);
      }),
    };
  };

  const exportData = (
    format: ExportFormat,
    filename: string,
    options?: ExportOptions
  ) => {
    const { tableColumns, dataColumns } = getColumnSelection(format, options);

    const columns = tableColumns.map(col => col.headerName);
    const rows = allRows.map(row => {
      return dataColumns.map(col => {
        let data: string | null = null;

        if (col.getDownloadData) {
          const cellData = col.getDownloadData(row);
          data = cellData === null ? null : String(cellData);
        } else if (col.getSearchValue) {
          const cellData = col.getSearchValue(row);
          data = cellData;
        } else {
          data = (row as any)?.[col.id || ''];
        }

        return data === null || data === undefined ? '-' : data;
      });
    });

    if (format === 'excel') {
      exportExcel({
        columns,
        rows,
        filename,
        headers: options?.headers,
        additionalTables: options?.additionalTables,
      });
    }

    if (format === 'pdf') {
      if (options?.pdfOpenInNewTab) {
        openPdfInNewTab({
          columns,
          rows,
          filename,
          headers: options?.headers,
          additionalTables: options?.additionalTables,
          orientation: 'landscape',
        });
        return;
      }

      exportPDF({
        columns,
        rows,
        orientation: 'landscape',
        filename,
        headers: options?.headers,
        additionalTables: options?.additionalTables,
      });
    }
  };

  const downloadCsv = (filename = 'data') => {
    let csvData: (string | number)[][] = [];
    // header
    csvData.push(columns.map(col => col.headerName));
    for (const row of allRows) {
      let data: (typeof csvData)[number] = [];

      for (const col of columns) {
        let item = (row?.[col.id as keyof typeof row] || '-') as
          | string
          | number;
        if (col?.getDownloadData) {
          const cellData = col.getDownloadData(row);
          item = cellData === null ? '-' : String(cellData);
        } else if (col.renderCell) {
          const rendered = col.renderCell(row);
          if (typeof rendered === 'string' || typeof rendered === 'number') {
            item = rendered;
          }
        }

        data.push(item);
      }
      csvData.push(data);
    }

    csvUtils.downloadCsv(csvData, filename);
  };

  const renderCsvIcon = (filename = 'data') => {
    return (
      <Tooltip title="Download CSV">
        <IconButton
          color="primary"
          size="small"
          onClick={() => downloadCsv(filename)}
        >
          <DownloadIcon />
        </IconButton>
      </Tooltip>
    );
  };

  const renderExcelIcon = (filename = 'data') => {
    return (
      <Tooltip title="Download Excel">
        <IconButton
          color="primary"
          size="small"
          onClick={() => exportData('excel', filename)}
        >
          <DownloadIcon />
        </IconButton>
      </Tooltip>
    );
  };

  const renderTable = () => {
    return <TableComponent {...tableProps} />;
  };

  return {
    tableProps,
    allRows,
    resetCondition,
    renderCsvIcon,
    renderExcelIcon,
    renderTable,
    exportData,
    downloadCsv,
  };
}
