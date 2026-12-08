import { useFormikContext } from "formik";
import { RiAddLine, RiDeleteBinLine } from "react-icons/ri";
import CheckBoxField from "../InputFields/CheckBoxField";

const OptionsTab = () => {
  const { values, setFieldValue } = useFormikContext();
  const customBadges = Array.isArray(values?.custom_badges) ? values.custom_badges : [];

  const handleAddBadge = () => {
    setFieldValue("custom_badges", [...customBadges, { name: "", enabled: false }]);
  };

  const handleRemoveBadge = (index) => {
    setFieldValue(
      "custom_badges",
      customBadges.filter((_, i) => i !== index)
    );
  };

  const handleToggleTrending = (checked) => {
    setFieldValue("is_trending", checked);
    if (checked) {
      setFieldValue("is_bestselling", false);
      setFieldValue("custom_badges", customBadges.map((b) => ({ ...b, enabled: false })));
    }
  };

  const handleToggleBestselling = (checked) => {
    setFieldValue("is_bestselling", checked);
    if (checked) {
      setFieldValue("is_trending", false);
      setFieldValue("custom_badges", customBadges.map((b) => ({ ...b, enabled: false })));
    }
  };

  const handleBadgeChange = (index, key, val) => {
    if (key === "enabled" && val) {
      setFieldValue("is_trending", false);
      setFieldValue("is_bestselling", false);
      setFieldValue(
        "custom_badges",
        customBadges.map((b, i) => ({ ...b, enabled: i === index }))
      );
      return;
    }
    const updated = customBadges.map((b, i) => (i === index ? { ...b, [key]: val } : b));
    setFieldValue("custom_badges", updated);
  };

  return (
    <>
      <CheckBoxField name="is_featured" title="Featured" helpertext="*Enabling this option will display a Featured tag on the product." />
      <CheckBoxField name="safe_checkout" title="SafeCheckout" helpertext="*A safe checkout image will appear on the product page. Modify the image in the theme options." />
      <CheckBoxField name="secure_checkout" title="SecureCheckout" helpertext="*A secure checkout image will appear on the product page. Modify the image in the theme options." />
      <CheckBoxField name="social_share" title="SocialShare" helpertext="*Enable this option to allow users to share the product on social media platforms." />
      <CheckBoxField name="encourage_order" title="EncourageOrder" helpertext="*A random order count between 1 and 100 will be displayed to motivate user purchases." />
      <CheckBoxField name="encourage_view" title="EncourageView" helpertext="*This feature encourages users to view products by presenting engaging content or prompts." />
      <div className="input-error">
        <div className="mb-3 row align-items-center">
          <label className="col-sm-2 col-form-label form-label-title">Trending</label>
          <div className="col-sm-10">
            <div className="ps-0 form-switch form-check">
              <label className="switch">
                <input
                  type="checkbox"
                  checked={Boolean(values?.is_trending)}
                  onChange={(e) => handleToggleTrending(e.target.checked)}
                />
                <span className="switch-state"></span>
              </label>
              <p className="help-text">*Enabling this will display a TRENDING badge on the product in the mobile app.</p>
            </div>
          </div>
        </div>
      </div>
      <div className="input-error">
        <div className="mb-3 row align-items-center">
          <label className="col-sm-2 col-form-label form-label-title">Bestseller</label>
          <div className="col-sm-10">
            <div className="ps-0 form-switch form-check">
              <label className="switch">
                <input
                  type="checkbox"
                  checked={Boolean(values?.is_bestselling)}
                  onChange={(e) => handleToggleBestselling(e.target.checked)}
                />
                <span className="switch-state"></span>
              </label>
              <p className="help-text">*Enabling this will display a BESTSELLER badge on the product in the mobile app.</p>
            </div>
          </div>
        </div>
      </div>
      <div className="input-error">
        <div className="mb-3 row align-items-start">
          <label className="col-sm-2 col-form-label form-label-title">Custom Badges</label>
          <div className="col-sm-10">
            <div className="d-flex flex-column gap-2">
              {customBadges.map((badge, index) => (
                <div key={index} className="d-flex align-items-center gap-2">
                  <div className="ps-0 form-switch form-check mb-0" style={{ flexShrink: 0 }}>
                    <label className="switch mb-0">
                      <input
                        type="checkbox"
                        checked={Boolean(badge.enabled)}
                        onChange={(e) => handleBadgeChange(index, "enabled", e.target.checked)}
                      />
                      <span className="switch-state"></span>
                    </label>
                  </div>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Badge name (e.g. EGG, CHEF SPECIAL)"
                    value={badge.name || ""}
                    onChange={(e) => handleBadgeChange(index, "name", e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm d-flex align-items-center"
                    onClick={() => handleRemoveBadge(index)}
                    title="Delete badge"
                  >
                    <RiDeleteBinLine size={16} />
                  </button>
                </div>
              ))}
              <div>
                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1"
                  onClick={handleAddBadge}
                >
                  <RiAddLine size={16} /> Add Custom Badge
                </button>
              </div>
            </div>
            <p className="help-text mt-1">*Add multiple custom badges, edit their names, toggle them on/off, or delete them.</p>
          </div>
        </div>
      </div>
      <CheckBoxField name="is_return" title="Return" helpertext="*Enable to make the product eligible for returns." />
      <CheckBoxField name="status" helpertext="*Toggle between Enabled and Disabled to control the availability of the product for purchase." />
    </>
  );
};

export default OptionsTab;
