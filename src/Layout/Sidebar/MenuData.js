import { RiArticleLine, RiCoinsLine, RiContactsLine, RiCoupon2Line, RiCurrencyFill, RiDatabase2Line, RiExchangeDollarFill, RiHomeLine, RiImageLine, RiListUnordered, RiNotification3Line, RiPagesLine, RiPercentLine, RiQuestionnaireLine, RiRefund2Line, RiSettings3Line, RiStore2Line, RiStore3Line, RiTruckLine, RiWalletLine, RiWindowLine } from "react-icons/ri";
import { isBismi } from "../../Utils/isBismi";

const MENUITEMS = [
  {
    title: "Dashboard",
    displayTitle: "Dashboard",
    icon: <RiHomeLine />,
    path: "/dashboard",
    type: "link"
  },
  {
    title: "Users",
    displayTitle: "Users",
    icon: <RiContactsLine />,
    type: "sub",
    children: [
      { title: "AddUser", path: "/user/create", displayTitle: "AddUser", permission: ["user.create"] },
      { title: "AllUsers", path: "/user", displayTitle: "AllUsers", permission: ["user.index"] },
      { title: "Role", path: "/role", displayTitle: "Role", permission: ["role.index"] },
    ],
  },
  {
    title: "Products",
    displayTitle: "Products",
    icon: <RiStore3Line />,
    type: "sub",
    children: [
      { title: "AddProduct", path: "/product/create", displayTitle: "Add Product", permission: ["product.create"] },
      { title: "AllProducts", path: "/product", displayTitle: "All Product", badgeType: 'badge bg-warning text-dark ml-3', badgeValue: 0, permission: ["product.create"] },
      ...(!isBismi() ? [{ title: "PearlXPUpdates", path: "/pearl-xp-updates", displayTitle: "Pearl XP Updates", permission: ["product.index"] }] : []),
      { title: "Featured Products", path: "/featured-product", displayTitle: "Featured Products", permission: ["product.create"] },
      { title: "Trending Products", path: "/trending-product", displayTitle: "Trending Products", permission: ["product.create"] },
      { title: "Bestselling Products", path: "/bestselling-product", displayTitle: "Bestselling Products", permission: ["product.create"] },
      { title: "OutOfStock Products", path: "/out-of-stock-product", displayTitle: "Out Of Stock Products", permission: ["product.index", "product.create"] },
      { title: "BulkUpload", path: "/product/bulk-import", displayTitle: "Bulk Upload", permission: ["product.create"] },
      { title: "Attributes", path: "/attribute", displayTitle: "All Attributes", permission: ["attribute.index", "attribute.create"] },
      { title: "Categories", path: "/category", displayTitle: "Categories", permission: ["category.index"] },
      { title: "Tags", path: "/tag", displayTitle: "All Tag", permission: ["tag.index", "tag.create"] },
      { title: "Q&A", path: "/qna", displayTitle: "All Tag", permission: ["question_and_answer.index", "question_and_answer.create"] },
    ],
  },
  {
    title: "MasterData",
    displayTitle: "Master Data",
    icon: <RiDatabase2Line />,
    type: "sub",
    children: [
      { title: "UploadNormalize", path: "/master-data/upload", displayTitle: "Upload & Normalize", permission: ["product.create", "product.index"] },
      { title: "MasterProducts", path: "/master-data/products", displayTitle: "Products", permission: ["product.index"] },
      { title: "MasterCategories", path: "/master-data/categories", displayTitle: "Categories", permission: ["category.index"] },
    ],
  },
  // Labm group deals (API v2)
  {
    title: "GroupDeals",
    displayTitle: "Group Deals",
    icon: <RiCoupon2Line />,
    type: "sub",
    children: [
      { title: "AllGroupDeals", path: "/group-deals", displayTitle: "All Group Deals", permission: ["product.index"] },
      { title: "CreateGroupDeal", path: "/group-deals/create", displayTitle: "Create Group Deal", permission: ["product.create"] },
    ],
  },
  // Labm sellers (API v2). Pages check the admin role on the server too.
  {
    title: "Sellers",
    displayTitle: "Sellers",
    icon: <RiStore2Line />,
    type: "sub",
    children: [
      { title: "AllSellers", path: "/sellers", displayTitle: "All Sellers", permission: ["product.index"] },
      { title: "AddSeller", path: "/sellers/create", displayTitle: "Add Seller", permission: ["product.create"] },
      { title: "SellerApplications", path: "/seller-applications", displayTitle: "Seller Applications", permission: ["product.index"] },
    ],
  },
  {
    title: "OfferBanners",
    displayTitle: "Offer Banners",
    icon: <RiImageLine />,
    path: "/offer-banner",
    permission: ["offer_banner.index"],
    type: "link"
  },
  {
    title: "Notifications",
    displayTitle: "Notifications",
    icon: <RiNotification3Line />,
    type: "sub",
    children: [
      { title: "AllNotifications", path: "/push-broadcast", displayTitle: "All Notifications", permission: ["push_broadcast.index"] },
      { title: "CreateNotification", path: "/push-broadcast/create", displayTitle: "Create Notification", permission: ["push_broadcast.create"] },
    ],
  },
  // {
  //   title: "Stores",
  //   displayTitle: "Store",
  //   icon: <RiStore2Line />,
  //   type: "sub",
  //   children: [
  //     { title: "AddStore", path: "/store/create", displayTitle: "Add Store", permission: ["store.create"] },
  //     { title: "AllStores", path: "/store", displayTitle: "All Stores", badgeType: 'badge bg-warning text-dark ml-3', badgeValue: 0, permission: ["store.index"] },
  //     { title: "Wallet", path: "/vendor_wallet", displayTitle: "Wallets", permission: ["vendor_wallet.index"] },
  //     { title: "CommissionHistory", path: "/commission_history", displayTitle: "Commission History", permission: ["commission_history.index"] },
  //     { title: "PaymentDetails", path: "/payment_account", displayTitle: "Payment Details", permission: ["payment_account.create"] },
  //     { title: "Withdrawal", displayTitle: "Withdrawal", path: "/withdraw_request", badgeType: 'badge bg-warning text-dark ml-3', badgeValue: 0, permission: ["withdraw_request.index"] },
  //   ],
  // },
  {
    title: "Orders",
    displayTitle: "Orders",
    icon: <RiListUnordered />,
    type: "sub",
    children: [
      { title: "AllOrders", path: "/order", displayTitle: "All Orders", permission: ["order.index"] },
      { title: "CreateOrder", path: "/order/create", displayTitle: "Create Order", permission: ["order.create"] }],
  },
  {
    title: "Media",
    displayTitle: "Media",
    icon: <RiImageLine />,
    path: "/attachment",
    permission: ["attachment.index", "attachment.create"],
    type: "link"
  },
  // {
  //   title: "Blog",
  //   displayTitle: "Blog",
  //   icon: <RiArticleLine />,
  //   type: "sub",
  //   children: [
  //     { title: "AllBlogs", path: "/blog", displayTitle: "All Blog", permission: ["blog.index"], },
  //     { title: "Categories", path: "/blog/category", displayTitle: "Category", permission: ["category.index", "category.create"], },
  //     { title: "Tags", path: "/blog/tag", displayTitle: "Tags", permission: ["tag.index", "tag.create"] },
  //   ],
  // },
  // {
  //   title: "Pages",
  //   displayTitle: "Pages",
  //   icon: <RiPagesLine />,
  //   path: "/page", permission: ["page.index"],
  //   type: "link"
  // },
  {
    title: "Taxes",
    displayTitle: "Taxes",
    icon: <RiPercentLine />,
    path: "/tax", permission: ["tax.index"],
    type: "link"
  },

  // {
  //   title: "Shipping",
  //   displayTitle: "Shipping",
  //   icon: <RiTruckLine />,
  //   path: "/shipping",
  //   permission: ["shipping.index"],
  //   type: "link"
  // },
  {
    title: "Coupons",
    displayTitle: "Coupons",
    icon: <RiCoupon2Line />,
    path: "/coupon",
    permission: ["coupon.index"],
    type: "link"
  },
  // {
  //   title: "Currencies",
  //   displayTitle: "Currency",
  //   icon: <RiCurrencyFill />,
  //   path: "/currency",
  //   permission: ["currency.index"],
  //   type: "link"
  // },
  {
    title: "Points",
    displayTitle: "Point",
    icon: <RiCoinsLine />,
    path: "/point",
    permission: ["point.index"],
    type: "link"
  },
  {
    title: "Wallet",
    displayTitle: "Wallet",
    icon: <RiWalletLine />,
    path: "/wallet",
    permission: ["wallet.index"],
    type: "link"
  },
  {
    title: "Refund",
    displayTitle: "Refund",
    icon: <RiExchangeDollarFill />,
    path: "/refund",
    permission: ["refund.index"],
    badgeType: 'badge bg-warning text-dark ml-3', badgeValue: 0,
    type: "link"
  },
  {
    title: "Reviews",
    displayTitle: "Reviews",
    icon: <RiRefund2Line />,
    path: "/review",
    permission: ["review.index"],
    type: "link"
  },
  {
    title: "FAQ's",
    displayTitle: "FAQ's",
    icon: <RiQuestionnaireLine />,
    path: "/faq",
    permission: ["faq.index"],
    type: "link"
  },
  // {
  //   title: "StoreFront",
  //   displayTitle: "Store Front",
  //   icon: <RiWindowLine />,
  //   type: "sub",
  //   children: [
  //     { title: "Themes", path: "/theme", displayTitle: "Theme", permission: ["theme.index"], },
  //     { title: "ThemeOptions", path: "/theme_option", displayTitle: "Theme Option", permission: ["theme_option.index"], }
  //   ],
  // },
  {
    title: "Settings",
    displayTitle: "Settings",
    icon: <RiSettings3Line />,
    path: "/setting",
    permission: ["setting.index"],
    type: "link"
  }
];

export default MENUITEMS;
