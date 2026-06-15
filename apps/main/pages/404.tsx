import { Button, Typography, Container, Box } from '@mui/material';
import { useRouter } from 'next/router';
import config from '@config';
import Head from 'next/head';
import { COLOR } from '@contexts/theme/context';
import Image from 'next/image';

const logoSrc = require('@public/assets/images/MHB_logo_coloured.png');
const notFoundSrc = require('@public/assets/images/404_cap.png');

const Custom404: FCPage = () => {
  const router = useRouter();
  return (
    <>
      <Head>
        <title>{`404 - This page could not be found.`}</title>
      </Head>

      <Box
        sx={{
          overflow: 'auto',
          backgroundColor: COLOR.SECONDARY_BG,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
        }}
      >
        <Container
          maxWidth="md"
          sx={{
            py: 5,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Image
            alt="404 illustration image"
            src={logoSrc}
            style={{ width: 170, height: 76, objectFit: 'contain' }}
          />
          <Box
            sx={{
              gap: -10,
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Typography sx={{ fontSize: 152, color: COLOR.FONT, mx: -3 }}>
              4
            </Typography>

            <Box sx={{ zIndex: 1 }}>
              <Image
                src={notFoundSrc}
                style={{ width: 170, height: 159, objectFit: 'contain' }}
                alt="404 illustration cap"
              />
            </Box>

            <Typography sx={{ fontSize: 152, color: COLOR.FONT, mx: -3 }}>
              4
            </Typography>
          </Box>

          <Typography
            variant="h1"
            sx={{
              mb: 2,
              color: '#38453b',
              textAlign: 'center',
              fontSize: { xs: '2rem', md: '2.25rem' },
            }}
          >
            {`Ooops… we are afraid that you have entered the wrong page address.`}
          </Typography>

          <Typography
            sx={{
              fontSize: 18,
              textAlign: 'center',
              color: t => t.palette.primary.main,
              fontWeight: 'bold',
            }}
          >
            {`The page you are looking for does not exist.`}
            <br />
            {`Please check entered address and try again or go to homepage.`}
          </Typography>
          <Button
            color="secondary"
            variant="contained"
            sx={{ width: '100%', maxWidth: 200, mt: 3, py: 1 }}
            onClick={() => router.push(config.VERIFIED_LOGIN_REDIRECT_URL)}
          >
            Back to Homepage 
          </Button>
        </Container>
      </Box>
    </>
  );
};

export default Custom404;
