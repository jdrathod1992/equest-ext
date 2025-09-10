import {
  Button,
  Link,
  Modal,
  reactExtension,
  Text,
  TextBlock,
  useShippingOptionTarget,
  useApi,
  View,
  Checkbox,
  useShippingAddress,
  useBuyerJourneyIntercept, 
} from "@shopify/ui-extensions-react/checkout";
import { useEffect, useState } from "react";

export default reactExtension(
  "purchase.checkout.shipping-option-item.render-after",
  () => <Extension />
);

function Extension() {
  const { shippingOptionTarget, isTargetSelected, renderMode } =
    useShippingOptionTarget();
  const shippingAddress = useShippingAddress();
  const { ui } = useApi();
  const {
    cost: { amount, currencyCode },
    title,
  } = shippingOptionTarget;
  
  const [isItCalifornia, setIsItCalifornia] = useState(false);
  const [isCheckboxChecked, setIsCheckboxChecked] = useState(false);
  const [showError, setShowError] = useState(false);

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

  useBuyerJourneyIntercept(() => {
    if (
      title === "2nd Day Shipping UPS/FedEx 2-3 business days" &&
      isTargetSelected &&
      isItCalifornia &&
      !isCheckboxChecked
    ) {
      return {
        behavior: "block",
        reason: "checkbox confirmation required",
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

  if (renderMode.overlay) {
    return (
      <Text>
        Shipping method: {title} is {isTargetSelected ? "" : "not"} selected.
      </Text>
    );
  }

  return (
    title === "2nd Day Shipping UPS/FedEx 2-3 business days" &&
    isTargetSelected &&
    isItCalifornia && (
      <>
        <Checkbox 
          id="checkbox" 
          name="checkbox"
          checked={isCheckboxChecked}
          onChange={() => setIsCheckboxChecked(!isCheckboxChecked)}
        >
          Orders with 2-day shipping must be placed before 11:00 am MT for
          same-day processing. Orders placed after 11:00 am will ship the next
          business day.
        </Checkbox>
        
        {showError && (
          <Text appearance="critical">
            Please confirm you understand that delivery time refers to business days only.
          </Text>
        )}
      </>
    )
  );
}