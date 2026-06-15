import { Box, CircularProgress, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { Link } from '@mmhe/client';

type Props = {
  getTooltipDetails: () => Promise<{
    items: { label: string; value: string }[];
    infoUrl: string;
  } | null>;
  showLink?: boolean;
};

/**
 * @example
 * Use in Table's renderTooltipContent
 *
 * renderTooltipContent: params => (
 *   <TooltipContent
 *     getTooltipDetails={async () => {
 *       const referenceNo = params.row.refNo;
 *       if (!referenceNo) return null;
 *
 *       const result = await getSubmissionTooltipDetails({
 *         referenceNo,
 *       });
 *
 *       if (!result.success) {
 *         snackbar.open(result.errorMessage);
 *         return null;
 *       } else {
 *         return {
 *           items: result.data.items,
 *           infoUrl: result.data.infoUrl.requestor,
 *         };
 *      }
 *    }}
 *  />
 * ),
 */
export default function TooltipContent(props: Props) {
  const { getTooltipDetails, showLink=true } = props;

  const [isFetching, setIsFetching] = useState(false);
  const [infoUrl, setInfoUrl] = useState('');
  const [items, setItems] = useState<{ label: string; value: string }[]>([]);

  useEffect(() => {
    const main = async () => {
      setIsFetching(true);
      const data = await getTooltipDetails();
      setIsFetching(false);

      if (!data) return;

      setInfoUrl(data.infoUrl);
      setItems(data.items);
    };

    main();
  }, []);

  return (
    <div
      style={{
        gap: 2,
        minWidth: 150,
        minHeight: 40,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {isFetching ? (
        <CircularProgress size={20} />
      ) : (
        <Box>
          {items.map((item, idx) => (
            <Box key={idx} sx={{ display: 'flex' }}>
              <Box sx={{ width: 110 }}>{`${item.label}`}</Box>

              <Box sx={{ width: 130 }}>
                {showLink && <Typography sx={{ color: '#FFFFFF' }}>{item.value}</Typography>}
              </Box>
            </Box>
          ))}

       
        </Box>
      )}
    </div>
  );
}
