const products = [
  {
    id: 1,
    name: "Laptop",
    price: 850,
    stock: 10
  },
  {
    id: 2,
    name: "Wireless Mouse",
    price: 25,
    stock: 50
  },
  {
    id: 3,
    name: "Mechanical Keyboard",
    price: 75,
    stock: 20
  }
];

let nextId = 4;

function validProduct(body) {
  return (
    body &&
    typeof body.name === "string" &&
    body.name.trim().length > 0 &&
    Number.isFinite(body.price) &&
    body.price >= 0 &&
    Number.isInteger(body.stock) &&
    body.stock >= 0
  );
}

exports.getProducts = (req, res) => {
  res.status(200).json(products);
};

exports.getProductById = (req, res) => {
  const product = products.find(
    p => p.id === Number(req.params.id)
  );

  if (!product) {
    return res.status(404).json({
      message: "Product not found"
    });
  }

  res.json(product);
};

exports.createProduct = (req, res) => {
  if (!validProduct(req.body)) {
    return res.status(400).json({
      message: "Invalid product details"
    });
  }

  const { name, price, stock } = req.body;

  const product = {
    id: nextId++,
    name: name.trim(),
    price,
    stock
  };

  products.push(product);

  res.status(201).json(product);
};

exports.updateProduct = (req, res) => {
  const product = products.find(
    p => p.id === Number(req.params.id)
  );

  if (!product) {
    return res.status(404).json({
      message: "Product not found"
    });
  }

  if (!validProduct(req.body)) {
    return res.status(400).json({
      message: "Invalid product details"
    });
  }

  product.name = req.body.name.trim();
  product.price = req.body.price;
  product.stock = req.body.stock;

  res.json(product);
};

exports.deleteProduct = (req, res) => {
  const index = products.findIndex(
    p => p.id === Number(req.params.id)
  );

  if (index === -1) {
    return res.status(404).json({
      message: "Product not found"
    });
  }

  products.splice(index, 1);

  res.json({
    message: "Product deleted successfully"
  });
};
