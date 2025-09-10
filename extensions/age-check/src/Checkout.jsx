import {
  reactExtension,
  Checkbox,
  BlockStack,
  Banner,
  useCartLines,
  useApi,
  useBuyerJourneyIntercept,
  Text,
  useShippingAddress,
  Link,
} from "@shopify/ui-extensions-react/checkout";
import { useEffect, useState } from "react";

// 1. Choose an extension target
export default reactExtension(
  "purchase.checkout.delivery-address.render-after",
  () => <Extension />
);

function Extension() {
  const [isChecked, setIsChecked] = useState(false);
  const cartLines = useCartLines();
  const { query } = useApi();
  const [hasCbdProduct, setHasCbdProduct] = useState(false);
  const [showError, setShowError] = useState(false);
  const [isItCalifornia, setIsItCalifornia] = useState(false);
  const shippingAddress = useShippingAddress();

  useEffect(() => {
    async function checkForCbdTag() {
      const productIds = cartLines.map((line) => line.merchandise.product.id);
      if (productIds.length === 0) {
        setHasCbdProduct(false);
        return;
      }

      const { data } = await query(
        `query($ids: [ID!]!) {
          nodes(ids: $ids) {
            ... on Product {
              id
              title
            tags
            }
          }
        }`,
        { variables: { ids: productIds } }
      );

      const productsWithTags = data?.nodes || [];
      const cbdProductInCart = productsWithTags.some(
        (product) => product && product.tags && product.tags.includes("cbd")
      );
      setHasCbdProduct(cbdProductInCart);
    }

    checkForCbdTag();
  }, [cartLines, query]);

  useBuyerJourneyIntercept(() => {
    if (!isChecked && hasCbdProduct) {
      return {
        behavior: "block",
        reason: "age verification required",
        perform: () => {
          setShowError(true);
        },
      };
    }

    return {
      behavior: "allow",
      perform: () => {
        setShowError(false);
      },
    };
  });

  useEffect(() => {
    if (shippingAddress?.provinceCode) {
      const restrictedStates = ["CA"];

      if (restrictedStates.includes(shippingAddress.provinceCode)) {
        setIsItCalifornia(true);
      } else {
        setIsItCalifornia(false);
      }
    }
  }, [shippingAddress]);
  if (!hasCbdProduct) {
    return null;
  }
  return (
    <BlockStack border={"dotted"} padding={"tight"}>
      <Banner>
        Must be 21 years of age or older to purchase any hemp-derived products
        in AL, CA, FL, GA, IA, KY, LA, MN, NY, OR, RI, TN, UT, VA, WV, WY.
      </Banner>
      <Checkbox onChange={() => setIsChecked(!isChecked)} checked={isChecked}>
        Please confirm you are over 21
      </Checkbox>
      {showError && isChecked === false && (
        <Text appearance="critical">Please confirm your age.</Text>
      )}
      {isItCalifornia && hasCbdProduct && (
        <Banner
          status="warning"
          children={
            <>
              <Text size="medium" emphasis="strong">
                CALIFORNIA WARNING
              </Text>
              : Consuming this product during pregnancy exposes your child to
              delta-9-THC, which can affect your child’s behavior and learning
              ability. For more information go to{" "}
              <Link target="_blank" to="http://www.p65warnings.ca.gov/cannabis">
                http://www.p65warnings.ca.gov/cannabis
              </Link>
            </>
          }
        />
      )}
    </BlockStack>
  );
}
