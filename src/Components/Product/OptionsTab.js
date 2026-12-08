import CheckBoxField from "../InputFields/CheckBoxField";
import SimpleInputField from "../InputFields/SimpleInputField";

const OptionsTab = () => {
  return (
    <>
      <CheckBoxField name="is_featured" title="Featured" helpertext="*Enabling this option will display a Featured tag on the product." />
      <CheckBoxField name="safe_checkout" title="SafeCheckout" helpertext="*A safe checkout image will appear on the product page. Modify the image in the theme options." />
      <CheckBoxField name="secure_checkout" title="SecureCheckout" helpertext="*A secure checkout image will appear on the product page. Modify the image in the theme options." />
      <CheckBoxField name="social_share" title="SocialShare" helpertext="*Enable this option to allow users to share the product on social media platforms." />
      <CheckBoxField name="encourage_order" title="EncourageOrder" helpertext="*A random order count between 1 and 100 will be displayed to motivate user purchases." />
      <CheckBoxField name="encourage_view" title="EncourageView" helpertext="*This feature encourages users to view products by presenting engaging content or prompts." />
      <CheckBoxField name="is_trending" title="Trending" helpertext="*Enabling this will display a TRENDING badge on the product in the mobile app." />
      <CheckBoxField name="is_bestselling" title="Bestseller" helpertext="*Enabling this will display a BESTSELLER badge on the product in the mobile app." />
      <CheckBoxField name="is_custom_badge" title="Custom Badge" helpertext="*Toggle to show or hide your custom badge on the product in the mobile app." />
      <SimpleInputField nameList={[{ name: "badge_text", title: "Custom Badge Name", placeholder: "e.g. CHEF SPECIAL, NEW, HOT" }]} />
      <CheckBoxField name="is_return" title="Return" helpertext="*Enable to make the product eligible for returns." />
      <CheckBoxField name="status" helpertext="*Toggle between Enabled and Disabled to control the availability of the product for purchase." />
    </>
  );
};

export default OptionsTab;
