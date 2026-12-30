export const replacePath = (path) => {
    let existingPath = [
        { path: 'qna', switchPath: 'question_and_answer' },
        { path: 'push-broadcast', switchPath: 'push_broadcast' },
        { path: 'offer-banner', switchPath: 'offer_banner' },
        { path: 'master-data', switchPath: 'product' },
        { path: 'pearl-xp-updates', switchPath: 'product' },
        // Labm v2 pages use the product permissions to decide who sees them
        { path: 'sellers', switchPath: 'product' },
        { path: 'seller-applications', switchPath: 'product' },
        { path: 'group-deals', switchPath: 'product' },
    ];
    let pathObj = existingPath.find((elem) => elem.path == path)
    return pathObj?.switchPath ? pathObj?.switchPath : path
}