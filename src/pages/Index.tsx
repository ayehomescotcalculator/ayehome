import { Helmet } from "react-helmet-async";
import { Calculator } from "@/components/Calculator";

const Index = () => {
  return (
    <>
      <Helmet>
        <title>Find out what you can really buy in Scotland – AyeHome</title>
        <meta name="description" content="Mortgage calculators tell you what a bank will lend. AyeHome tells you what that can actually buy in Scotland — real lending rules, live LBTT, real overbid cash." />
        <link rel="canonical" href="https://ayehome.app/" />
        <meta property="og:title" content="Find out what you can really buy in Scotland – AyeHome" />
        <meta property="og:description" content="Mortgage calculators tell you what a bank will lend. AyeHome tells you what that can actually buy in Scotland — real lending rules, live LBTT, real overbid cash." />
        <meta property="og:url" content="https://ayehome.app/" />
        <meta property="og:type" content="website" />
      </Helmet>
      <Calculator />
    </>
  );
};

export default Index;
